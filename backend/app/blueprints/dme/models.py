from datetime import datetime
from app.extensions import db

class Patient(db.Model):
    __tablename__ = 'patients'

    id = db.Column(db.Integer, primary_key=True)
    nom = db.Column(db.String(100), nullable=False)
    prenom = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=True)
    telephone = db.Column(db.String(20), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'nom': self.nom,
            'prenom': self.prenom,
            'email': self.email,
            'telephone': self.telephone,
        }


class Dossier(db.Model):
    __tablename__ = 'dossiers_medicaux'

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False, unique=True)
    blood_type = db.Column(db.String(10), nullable=True)
    
    # Sensitive fields stored as encrypted string blobs
    allergies = db.Column(db.Text, nullable=True)          # AES encrypted
    medical_history = db.Column(db.Text, nullable=True)    # AES encrypted
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    consultations = db.relationship('Consultation', backref='dossier', lazy=True, cascade="all, delete-orphan")
    examens = db.relationship('Examen', backref='dossier', lazy=True, cascade="all, delete-orphan")
    patient = db.relationship('Patient', foreign_keys=[patient_id])

    def to_dict(self):
        return {
            "id": self.id,
            "patient_id": self.patient_id,
            "blood_type": self.blood_type,
            "allergies": self.allergies,
            "medical_history": self.medical_history,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }


class Consultation(db.Model):
    __tablename__ = 'consultations'

    id = db.Column(db.Integer, primary_key=True)
    dossier_id = db.Column(db.Integer, db.ForeignKey('dossiers_medicaux.id'), nullable=False)
    medecin_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    consultation_date = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Encrypted fields
    symptoms = db.Column(db.Text, nullable=False)           # AES encrypted
    diagnosis = db.Column(db.Text, nullable=False)          # AES encrypted
    notes = db.Column(db.Text, nullable=True)               # AES encrypted

    # Relationships
    prescriptions = db.relationship('Prescription', backref='consultation', lazy=True, cascade="all, delete-orphan")
    medecin = db.relationship('User', foreign_keys=[medecin_id])

    def to_dict(self):
        return {
            "id": self.id,
            "dossier_id": self.dossier_id,
            "medecin_id": self.medecin_id,
            "medecin_nom": f"{self.medecin.nom} {self.medecin.prenom}" if self.medecin else None,
            "consultation_date": self.consultation_date.isoformat(),
            "symptoms": self.symptoms,
            "diagnosis": self.diagnosis,
            "notes": self.notes
        }


class Prescription(db.Model):
    __tablename__ = 'prescriptions'

    id = db.Column(db.Integer, primary_key=True)
    consultation_id = db.Column(db.Integer, db.ForeignKey('consultations.id'), nullable=False)
    date_prescribed = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(20), default='active')  # active, dispensed, expired

    items = db.relationship('PrescriptionItem', backref='prescription', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "consultation_id": self.consultation_id,
            "date_prescribed": self.date_prescribed.isoformat(),
            "status": self.status,
            "items": [item.to_dict() for item in self.items]
        }


class PrescriptionItem(db.Model):
    __tablename__ = 'prescription_items'

    id = db.Column(db.Integer, primary_key=True)
    prescription_id = db.Column(db.Integer, db.ForeignKey('prescriptions.id'), nullable=False)
    drug_name = db.Column(db.String(255), nullable=False)
    dosage = db.Column(db.String(100), nullable=False)
    duration = db.Column(db.String(50), nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "prescription_id": self.prescription_id,
            "drug_name": self.drug_name,
            "dosage": self.dosage,
            "duration": self.duration
        }


class Examen(db.Model):
    __tablename__ = 'examens'

    id = db.Column(db.Integer, primary_key=True)
    dossier_id = db.Column(db.Integer, db.ForeignKey('dossiers_medicaux.id'), nullable=False)
    type_examen = db.Column(db.String(150), nullable=False)
    resultats = db.Column(db.Text, nullable=False)           # AES encrypted
    prescrit_par = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    effectue_par = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    date_examen = db.Column(db.DateTime, default=datetime.utcnow)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    prescripteur = db.relationship('User', foreign_keys=[prescrit_par])
    laborantin = db.relationship('User', foreign_keys=[effectue_par])

    def to_dict(self):
        return {
            "id": self.id,
            "dossier_id": self.dossier_id,
            "type_examen": self.type_examen,
            "resultats": self.resultats,
            "prescrit_par": self.prescrit_par,
            "prescrit_par_nom": f"{self.prescripteur.nom} {self.prescripteur.prenom}" if self.prescripteur else None,
            "effectue_par": self.effectue_par,
            "effectue_par_nom": f"{self.laborantin.nom} {self.laborantin.prenom}" if self.laborantin else None,
            "date_examen": self.date_examen.isoformat()
        }


class Vaccin(db.Model):
    __tablename__ = 'vaccins'

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False)
    nom_vaccin = db.Column(db.String(100), nullable=False)
    date_administration = db.Column(db.DateTime, default=datetime.utcnow)
    administre_par = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    numero_lot = db.Column(db.String(50), nullable=True)
    date_rappel = db.Column(db.DateTime, nullable=True)

    agent_sante = db.relationship('User', foreign_keys=[administre_par])

    def to_dict(self):
        return {
            "id": self.id,
            "patient_id": self.patient_id,
            "nom_vaccin": self.nom_vaccin,
            "date_administration": self.date_administration.isoformat(),
            "administre_par": self.administre_par,
            "administre_par_nom": f"{self.agent_sante.nom} {self.agent_sante.prenom}" if self.agent_sante else None,
            "numero_lot": self.numero_lot,
            "date_rappel": self.date_rappel.isoformat() if self.date_rappel else None
        }


class ConstantesVitales(db.Model):
    __tablename__ = 'constantes_vitales'

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False)
    tension_arterielle = db.Column(db.String(20), nullable=True)  # e.g., "120/80"
    temperature = db.Column(db.Float, nullable=True)             # in Celsius
    pouls = db.Column(db.Integer, nullable=True)                 # bpm
    poids = db.Column(db.Float, nullable=True)                   # kg
    taille = db.Column(db.Float, nullable=True)                  # cm
    sp_o2 = db.Column(db.Integer, nullable=True)                 # percentage
    enregistre_par = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    date_mesure = db.Column(db.DateTime, default=datetime.utcnow)

    enregistreur = db.relationship('User', foreign_keys=[enregistre_par])

    def to_dict(self):
        return {
            "id": self.id,
            "patient_id": self.patient_id,
            "tension_arterielle": self.tension_arterielle,
            "temperature": self.temperature,
            "pouls": self.pouls,
            "poids": self.poids,
            "taille": self.taille,
            "sp_o2": self.sp_o2,
            "enregistre_par": self.enregistre_par,
            "enregistre_par_nom": f"{self.enregistreur.nom} {self.enregistreur.prenom}" if self.enregistreur else None,
            "date_mesure": self.date_mesure.isoformat()
        }
