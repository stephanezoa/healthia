# app/blueprints/auth/models.py
from datetime import datetime
from app.extensions import db
import bcrypt


class Role:
    """Constantes pour les rôles utilisateur."""
    SUPER_ADMIN = 'super_admin'
    ADMIN = 'admin'
    MEDECIN = 'medecin'
    INFIRMIER = 'infirmier'
    PHARMACIEN = 'pharmacien'
    PATIENT = 'patient'
    SECRETAIRE = 'secretaire'

    ALL = [SUPER_ADMIN, ADMIN, MEDECIN, INFIRMIER, PHARMACIEN, PATIENT, SECRETAIRE]
    SOIGNANTS = [MEDECIN, INFIRMIER, PHARMACIEN]


class User(db.Model):
    __tablename__ = 'users'

    id               = db.Column(db.Integer, primary_key=True)
    nom              = db.Column(db.String(100), nullable=False)
    prenom           = db.Column(db.String(100), nullable=False)
    email            = db.Column(db.String(150), unique=True, nullable=False, index=True)
    password_hash    = db.Column(db.Text, nullable=False)
    role             = db.Column(db.String(50), nullable=False, default=Role.PATIENT)
    etablissement_id = db.Column(db.Integer, db.ForeignKey('etablissements.id'), nullable=True)
    specialite       = db.Column(db.String(100), nullable=True)  # Pour médecins
    telephone        = db.Column(db.String(20), nullable=True)
    actif            = db.Column(db.Boolean, default=True)
    derniere_connexion = db.Column(db.DateTime, nullable=True)
    created_at       = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at       = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    etablissement = db.relationship('Etablissement', backref='personnel', lazy='select')

    def set_password(self, password: str) -> None:
        """Hash le mot de passe avec bcrypt."""
        self.password_hash = bcrypt.hashpw(
            password.encode('utf-8'),
            bcrypt.gensalt(rounds=12)
        ).decode('utf-8')

    def check_password(self, password: str) -> bool:
        """Vérifie le mot de passe contre le hash."""
        return bcrypt.checkpw(
            password.encode('utf-8'),
            self.password_hash.encode('utf-8')
        )

    def has_role(self, *roles) -> bool:
        """Vérifie si l'utilisateur possède au moins un des rôles donnés."""
        return self.role in roles

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'nom': self.nom,
            'prenom': self.prenom,
            'email': self.email,
            'role': self.role,
            'specialite': self.specialite,
            'etablissement_id': self.etablissement_id,
            'actif': self.actif,
            'derniere_connexion': self.derniere_connexion.isoformat() if self.derniere_connexion else None,
            'created_at': self.created_at.isoformat(),
        }

    def __repr__(self):
        return f'<User {self.email} [{self.role}]>'


class TokenBlacklist(db.Model):
    """Tokens JWT révoqués (logout)."""
    __tablename__ = 'token_blacklist'

    id         = db.Column(db.Integer, primary_key=True)
    jti        = db.Column(db.String(36), unique=True, nullable=False, index=True)
    token_type = db.Column(db.String(10), nullable=False)  # 'access' ou 'refresh'
    user_id    = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    revoked_at = db.Column(db.DateTime, default=datetime.utcnow)
    expires_at = db.Column(db.DateTime, nullable=False)

    def __repr__(self):
        return f'<TokenBlacklist jti={self.jti}>'


class AuditLog(db.Model):
    """Journal de chaque accès aux données médicales (conformité ANTIC)."""
    __tablename__ = 'audit_log'

    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=True)
    action     = db.Column(db.String(50), nullable=False)    # READ, WRITE, DELETE, LOGIN
    ressource  = db.Column(db.String(100), nullable=True)    # DME, CARTE, RDV...
    details    = db.Column(db.JSON, nullable=True)
    ip_address = db.Column(db.String(45), nullable=True)
    user_agent = db.Column(db.Text, nullable=True)
    timestamp  = db.Column(db.DateTime, default=datetime.utcnow, index=True)
