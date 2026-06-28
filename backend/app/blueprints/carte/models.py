# app/blueprints/carte/models.py
from datetime import datetime, timedelta
from app.extensions import db
import secrets


class StatutCarte:
    ACTIVE   = 'ACTIVE'
    REVOQUEE = 'REVOQUEE'
    EXPIREE  = 'EXPIREE'
    PERDUE   = 'PERDUE'


class CarteMedicale(db.Model):
    __tablename__ = 'cartes_medicales'

    id              = db.Column(db.Integer, primary_key=True)
    patient_id      = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False, index=True)
    uid_nfc         = db.Column(db.String(100), unique=True, nullable=False)  # UID puce NFC
    qr_code_token   = db.Column(db.String(255), unique=True, nullable=True)   # Token QR secours
    statut          = db.Column(db.String(20), default=StatutCarte.ACTIVE)
    date_emission   = db.Column(db.DateTime, default=datetime.utcnow)
    date_expiration = db.Column(db.DateTime, nullable=True)
    emis_par        = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    motif_revocation = db.Column(db.String(200), nullable=True)
    revoquee_le     = db.Column(db.DateTime, nullable=True)
    created_at      = db.Column(db.DateTime, default=datetime.utcnow)

    # Relations
    patient  = db.relationship('Patient', backref='carte', lazy='select')
    emetteur = db.relationship('User', backref='cartes_emises', lazy='select')

    @staticmethod
    def generer_qr_token() -> str:
        """Génère un token aléatoire sécurisé pour le QR code."""
        return secrets.token_urlsafe(32)

    def est_valide(self) -> bool:
        """Vérifie que la carte est active et non expirée."""
        if self.statut != StatutCarte.ACTIVE:
            return False
        if self.date_expiration and datetime.utcnow() > self.date_expiration:
            return False
        return True

    def revoquer(self, motif: str) -> None:
        """Révoque la carte."""
        self.statut = StatutCarte.REVOQUEE
        self.motif_revocation = motif
        self.revoquee_le = datetime.utcnow()

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'uid_nfc': self.uid_nfc,
            'statut': self.statut,
            'date_emission': self.date_emission.isoformat(),
            'date_expiration': self.date_expiration.isoformat() if self.date_expiration else None,
            'est_valide': self.est_valide(),
        }
