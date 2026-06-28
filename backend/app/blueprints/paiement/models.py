# app/blueprints/paiement/models.py
from datetime import datetime
from app.extensions import db

class Facture(db.Model):
    __tablename__ = 'factures'

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    montant = db.Column(db.Float, nullable=False)
    description = db.Column(db.String(255), nullable=True)
    statut = db.Column(db.String(20), default='PENDING')  # PENDING, PAID, FAILED
    reference_paiement = db.Column(db.String(100), unique=True, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationship to user
    patient = db.relationship('User', foreign_keys=[patient_id], backref='factures')

    def to_dict(self):
        return {
            "id": self.id,
            "patient_id": self.patient_id,
            "patient_name": f"{self.patient.prenom} {self.patient.nom}" if self.patient else None,
            "montant": self.montant,
            "description": self.description,
            "statut": self.statut,
            "reference_paiement": self.reference_paiement,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }
