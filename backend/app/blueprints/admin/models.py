from datetime import datetime
from app.extensions import db

class Etablissement(db.Model):
    __tablename__ = 'etablissements'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), unique=True, nullable=False)
    type = db.Column(db.String(50), nullable=False)  # hopital, clinique, pharmacie
    address = db.Column(db.String(255), nullable=True)
    phone = db.Column(db.String(50), nullable=True)
    email = db.Column(db.String(100), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    staff = db.relationship('Personnel', backref='etablissement', lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "type": self.type,
            "address": self.address,
            "phone": self.phone,
            "email": self.email,
            "created_at": self.created_at.isoformat()
        }


class Personnel(db.Model):
    __tablename__ = 'personnels'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    etablissement_id = db.Column(db.Integer, db.ForeignKey('etablissements.id'), nullable=True)
    specialty = db.Column(db.String(100), nullable=True)  # cardiologue, generaliste, pharmacien, etc
    license_number = db.Column(db.String(100), unique=True, nullable=True) # professional license id
    hire_date = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship('User', backref=db.backref('personnel_profile', uselist=False))

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "username": self.user.email if self.user else None,
            "role": self.user.role.name if self.user and self.user.role else None,
            "etablissement_id": self.etablissement_id,
            "etablissement_name": self.etablissement.name if self.etablissement else None,
            "specialty": self.specialty,
            "license_number": self.license_number,
            "hire_date": self.hire_date.isoformat() if self.hire_date else None
        }
