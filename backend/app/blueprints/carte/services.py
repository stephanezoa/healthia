# app/blueprints/carte/services.py
from datetime import datetime, timedelta
import qrcode
import io, base64
from app.extensions import db
from app.blueprints.carte.models import CarteMedicale, StatutCarte
from app.blueprints.auth.models import User, Role


class CarteService:

    def creer_carte(self, patient_id: int, uid_nfc: str,
                    emis_par_id: int, duree_ans: int = 3) -> CarteMedicale:
        """Crée une nouvelle carte médicale pour un patient."""
        # Vérifier qu'il n'existe pas déjà une carte active
        existante = CarteMedicale.query.filter_by(
            patient_id=patient_id, statut=StatutCarte.ACTIVE
        ).first()
        if existante:
            raise ValueError('Ce patient possède déjà une carte active')

        # Vérifier que l'UID NFC n'est pas déjà utilisé
        if CarteMedicale.query.filter_by(uid_nfc=uid_nfc).first():
            raise ValueError('Cet UID NFC est déjà attribué')

        carte = CarteMedicale(
            patient_id=patient_id,
            uid_nfc=uid_nfc,
            qr_code_token=CarteMedicale.generer_qr_token(),
            emis_par=emis_par_id,
            date_expiration=datetime.utcnow() + timedelta(days=365 * duree_ans),
        )
        db.session.add(carte)
        db.session.commit()
        return carte

    def scanner_carte(self, uid_nfc: str) -> dict:
        """
        Lit la carte NFC et retourne le résumé du patient.
        Utilisé par les médecins à l'accueil.
        """
        carte = CarteMedicale.query.filter_by(uid_nfc=uid_nfc).first()
        if not carte:
            raise ValueError('Carte non reconnue')
        if not carte.est_valide():
            raise ValueError(f'Carte {carte.statut.lower()}')
        return {
            'carte': carte.to_dict(),
            'patient': carte.patient.to_dict() if carte.patient else None,
        }

    def generer_qr_image(self, patient_id: int) -> str:
        """
        Génère l'image QR code en base64 pour un patient.
        Le QR contient le token d'authentification de secours.
        """
        carte = CarteMedicale.query.filter_by(
            patient_id=patient_id, statut=StatutCarte.ACTIVE
        ).first()
        if not carte:
            raise ValueError('Aucune carte active pour ce patient')

        # Générer l'image QR
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_H,
            box_size=10,
            border=4,
        )
        qr.add_data(carte.qr_code_token)
        qr.make(fit=True)

        img = qr.make_image(fill_color="black", back_color="white")
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        buffer.seek(0)

        return base64.b64encode(buffer.getvalue()).decode()

    def revoquer_carte(self, carte_id: int, motif: str) -> CarteMedicale:
        """Révoque une carte (perte, vol, expiration)."""
        carte = CarteMedicale.query.get_or_404(carte_id)
        if carte.statut == StatutCarte.REVOQUEE:
            raise ValueError('Carte déjà révoquée')
        carte.revoquer(motif)
        db.session.commit()
        return carte

    def modifier_carte(self, carte_id: int, data: dict) -> CarteMedicale:
        """Met à jour les informations d'une carte médicale."""
        carte = CarteMedicale.query.get_or_404(carte_id)
        
        uid_nfc = data.get('uid_nfc')
        if uid_nfc and uid_nfc != carte.uid_nfc:
            if CarteMedicale.query.filter_by(uid_nfc=uid_nfc).first():
                raise ValueError('Cet UID NFC est déjà attribué')
            carte.uid_nfc = uid_nfc
            
        if 'statut' in data:
            carte.statut = data['statut']
            
        if 'date_expiration' in data:
            exp = data['date_expiration']
            if isinstance(exp, str):
                from dateutil.parser import parse
                carte.date_expiration = parse(exp)
            else:
                carte.date_expiration = exp
                
        db.session.commit()
        return carte

