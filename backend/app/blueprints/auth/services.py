# app/blueprints/auth/services.py
from datetime import datetime, timezone
from flask import current_app
from flask_jwt_extended import create_access_token, create_refresh_token, get_jti
from app.extensions import db, redis_client
from app.blueprints.auth.models import User, TokenBlacklist, AuditLog, Role
from app.blueprints.carte.models import CarteMedicale


class AuthService:

    def login_email(self, email: str, password: str, ip: str, user_agent: str) -> dict:
        """
        Authentification classique email + mot de passe.
        Retourne les tokens JWT ou lève une ValueError.
        """
        user = User.query.filter_by(email=email.lower(), actif=True).first()
        if not user or not user.check_password(password):
            self._log_echec(email, ip, 'LOGIN_FAILED')
            raise ValueError('Email ou mot de passe incorrect')

        user.derniere_connexion = datetime.utcnow()
        db.session.commit()

        tokens = self._generer_tokens(user)
        self._log_succes(user, ip, user_agent, 'LOGIN_EMAIL')
        return tokens

    def login_nfc(self, uid_nfc: str, ip: str, user_agent: str) -> dict:
        """
        Authentification via scan NFC de la carte médicale.
        Retourne les données patient + token JWT.
        """
        carte = CarteMedicale.query.filter_by(uid_nfc=uid_nfc).first()
        if not carte:
            raise ValueError('Carte médicale non reconnue')
        if not carte.est_valide():
            raise ValueError(f'Carte invalide : statut {carte.statut}')

        patient_user = User.query.filter_by(
            id=carte.patient_id, actif=True
        ).first()
        if not patient_user:
            raise ValueError('Patient introuvable ou désactivé')

        patient_user.derniere_connexion = datetime.utcnow()
        db.session.commit()

        tokens = self._generer_tokens(patient_user)
        self._log_succes(patient_user, ip, user_agent, 'LOGIN_NFC')
        return {**tokens, 'carte': carte.to_dict()}

    def login_qr(self, qr_token: str, ip: str, user_agent: str) -> dict:
        """
        Authentification via QR code de secours.
        """
        carte = CarteMedicale.query.filter_by(qr_code_token=qr_token).first()
        if not carte or not carte.est_valide():
            raise ValueError('QR code invalide ou expiré')

        patient_user = User.query.filter_by(id=carte.patient_id, actif=True).first()
        if not patient_user:
            raise ValueError('Patient introuvable')

        tokens = self._generer_tokens(patient_user)
        self._log_succes(patient_user, ip, user_agent, 'LOGIN_QR')
        return tokens

    def refresh_token(self, user_id: int) -> dict:
        """Génère un nouveau access token depuis le refresh token."""
        user = User.query.get(user_id)
        if not user or not user.actif:
            raise ValueError('Utilisateur introuvable')
        access_token = create_access_token(identity=self._build_identity(user))
        return {'access_token': access_token}

    def logout(self, jti: str, user_id: int, token_type: str, expires_at) -> None:
        """Révoque le token en l'ajoutant à la blacklist."""
        blacklisted = TokenBlacklist(
            jti=jti,
            token_type=token_type,
            user_id=user_id,
            expires_at=datetime.fromtimestamp(expires_at, tz=timezone.utc).replace(tzinfo=None) if isinstance(expires_at, (int, float)) else expires_at,
        )
        db.session.add(blacklisted)
        db.session.commit()
        # Aussi dans Redis pour vérification rapide
        if redis_client:
            try:
                redis_client.setex(f'blacklist:{jti}', 3600, '1')
            except Exception:
                pass

    def changer_password(self, user_id: int, ancien: str, nouveau: str, confirmation: str) -> None:
        if nouveau != confirmation:
            raise ValueError('Les mots de passe ne correspondent pas')
        user = User.query.get_or_404(user_id)
        if not user.check_password(ancien):
            raise ValueError('Ancien mot de passe incorrect')
        user.set_password(nouveau)
        db.session.commit()

    def _generer_tokens(self, user: User) -> dict:
        identity = self._build_identity(user)
        return {
            'access_token': create_access_token(identity=identity),
            'refresh_token': create_refresh_token(identity=identity),
            'token_type': 'Bearer',
            'user': user.to_dict(),
        }

    @staticmethod
    def _build_identity(user: User) -> dict:
        """Payload JWT : id + rôle + établissement."""
        return {
            'id': user.id,
            'role': user.role,
            'etablissement_id': user.etablissement_id,
        }

    def _log_succes(self, user: User, ip: str, ua: str, action: str) -> None:
        db.session.add(AuditLog(
            user_id=user.id, action=action,
            ip_address=ip, user_agent=ua
        ))
        db.session.commit()

    def _log_echec(self, email: str, ip: str, action: str) -> None:
        db.session.add(AuditLog(
            action=action, ip_address=ip,
            details={'email_tente': email}
        ))
        db.session.commit()

    def is_token_revoked(self, jti: str) -> bool:
        """Vérifie si un token est dans la blacklist (Redis en priorité)."""
        if redis_client:
            try:
                if redis_client.get(f'blacklist:{jti}'):
                    return True
            except Exception:
                pass
        return TokenBlacklist.query.filter_by(jti=jti).first() is not None

    def register(self, nom: str, prenom: str, email: str, password: str,
                 role: str = 'patient', telephone: str = None) -> dict:
        """Inscription d'un nouvel utilisateur."""
        if User.query.filter_by(email=email.lower()).first():
            raise ValueError('Un compte avec cet email existe déjà')
        user = User(
            nom=nom,
            prenom=prenom,
            email=email.lower(),
            role=role,
            telephone=telephone,
        )
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        tokens = self._generer_tokens(user)
        return tokens

    def update_profile(self, user_id: int, data: dict) -> dict:
        """Met à jour le profil de l'utilisateur connecté."""
        user = User.query.get_or_404(user_id)
        for field in ('nom', 'prenom', 'telephone', 'specialite'):
            if field in data and data[field] is not None:
                setattr(user, field, data[field])
        db.session.commit()
        return user.to_dict()
