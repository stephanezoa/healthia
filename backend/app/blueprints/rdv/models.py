from datetime import datetime
from app.extensions import db

class RendezVous(db.Model):
    __tablename__ = 'rendez_vous'

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    medecin_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    appointment_date = db.Column(db.DateTime, nullable=False)
    reason = db.Column(db.String(255), nullable=True)
    status = db.Column(db.String(20), default='scheduled')  # scheduled, completed, cancelled
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    patient = db.relationship('User', foreign_keys=[patient_id], backref='appointments_as_patient')
    medecin = db.relationship('User', foreign_keys=[medecin_id], backref='appointments_as_doctor')

    def to_dict(self):
        return {
            "id": self.id,
            "patient_id": self.patient_id,
            "patient_name": f"{self.patient.prenom} {self.patient.nom}" if self.patient else None,
            "medecin_id": self.medecin_id,
            "medecin_name": f"{self.medecin.prenom} {self.medecin.nom}" if self.medecin else None,
            "appointment_date": self.appointment_date.isoformat(),
            "reason": self.reason,
            "status": self.status,
            "created_at": self.created_at.isoformat()
        }
