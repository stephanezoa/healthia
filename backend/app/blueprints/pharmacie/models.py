from datetime import datetime
from app.extensions import db

class Medicament(db.Model):
    __tablename__ = 'medicaments'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), unique=True, nullable=False)
    compound = db.Column(db.String(150), nullable=True)  # active chemical compound
    description = db.Column(db.Text, nullable=True)
    price = db.Column(db.Float, nullable=False, default=0.0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    stocks = db.relationship('Stock', backref='medicament', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "compound": self.compound,
            "description": self.description,
            "price": self.price,
            "created_at": self.created_at.isoformat()
        }


class Stock(db.Model):
    __tablename__ = 'pharmacy_stocks'

    id = db.Column(db.Integer, primary_key=True)
    medicament_id = db.Column(db.Integer, db.ForeignKey('medicaments.id'), nullable=False)
    quantity = db.Column(db.Integer, nullable=False, default=0)
    threshold = db.Column(db.Integer, nullable=False, default=10) # low stock trigger level
    batch_number = db.Column(db.String(50), nullable=True)
    expiry_date = db.Column(db.DateTime, nullable=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "medicament_id": self.medicament_id,
            "medicament_name": self.medicament.name if self.medicament else None,
            "quantity": self.quantity,
            "threshold": self.threshold,
            "batch_number": self.batch_number,
            "expiry_date": self.expiry_date.isoformat() if self.expiry_date else None,
            "updated_at": self.updated_at.isoformat()
        }


class Dispensation(db.Model):
    __tablename__ = 'dispensations'

    id = db.Column(db.Integer, primary_key=True)
    prescription_id = db.Column(db.Integer, db.ForeignKey('prescriptions.id'), nullable=False)
    pharmacist_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    dispensed_at = db.Column(db.DateTime, default=datetime.utcnow)
    cost_total = db.Column(db.Float, default=0.0)

    prescription = db.relationship('Prescription', backref='dispensation', uselist=False)
    pharmacist = db.relationship('User', foreign_keys=[pharmacist_id])

    def to_dict(self):
        return {
            "id": self.id,
            "prescription_id": self.prescription_id,
            "pharmacist_id": self.pharmacist_id,
            "pharmacist_name": self.pharmacist.email if self.pharmacist else None,
            "dispensed_at": self.dispensed_at.isoformat(),
            "cost_total": self.cost_total
        }
