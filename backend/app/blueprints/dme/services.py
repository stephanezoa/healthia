from datetime import datetime
from app.extensions import db
from app.blueprints.dme.models import Patient, Dossier, Consultation, Prescription, PrescriptionItem, Examen, Vaccin, ConstantesVitales
from app.utils.crypto import encrypt_data, decrypt_data

class DmeService:

    def get_dossier_complet(self, patient_id: int, viewer_id: int, user_role: str) -> dict:
        """
        Retrieve the complete medical folder (Dossier), including consultations, 
        examinations, vaccinations, and vital signs, with decrypted data.
        """
        # RBAC Check: Patient can only view their own; doctor/admin/infirmier can view any.
        if user_role == 'patient' and viewer_id != patient_id:
            raise ValueError("Accès refusé : vous ne pouvez consulter que votre propre dossier")

        dossier = Dossier.query.filter_by(patient_id=patient_id).first()
        if not dossier:
            # If not initialized, auto-create a dossier shell
            dossier = Dossier(patient_id=patient_id, blood_type="")
            db.session.add(dossier)
            db.session.commit()

        # Decrypt Dossier sensitive fields
        allergies = decrypt_data(dossier.allergies) if dossier.allergies else ""
        medical_history = decrypt_data(dossier.medical_history) if dossier.medical_history else ""

        dossier_dict = dossier.to_dict()
        dossier_dict['allergies'] = allergies
        dossier_dict['medical_history'] = medical_history

        # Decrypt consultations
        consultations = []
        for consult in dossier.consultations:
            c_dict = consult.to_dict()
            c_dict['symptoms'] = decrypt_data(consult.symptoms) if consult.symptoms else ""
            c_dict['diagnosis'] = decrypt_data(consult.diagnosis) if consult.diagnosis else ""
            c_dict['notes'] = decrypt_data(consult.notes) if consult.notes else ""
            
            # Add prescriptions
            c_dict['prescriptions'] = [presc.to_dict() for presc in consult.prescriptions]
            consultations.append(c_dict)
        dossier_dict['consultations'] = consultations

        # Decrypt examinations
        examens = []
        for exam in dossier.examens:
            ex_dict = exam.to_dict()
            ex_dict['resultats'] = decrypt_data(exam.resultats) if exam.resultats else ""
            examens.append(ex_dict)
        dossier_dict['examens'] = examens

        # Get vaccinations
        vaccins = Vaccin.query.filter_by(patient_id=patient_id).all()
        dossier_dict['vaccins'] = [v.to_dict() for v in vaccins]

        # Get vital signs (constantes)
        constantes = ConstantesVitales.query.filter_by(patient_id=patient_id).order_by(ConstantesVitales.date_mesure.desc()).all()
        dossier_dict['constantes'] = [c.to_dict() for c in constantes]

        # Get patient info
        dossier_dict['patient'] = dossier.patient.to_dict() if dossier.patient else None

        return dossier_dict

    def update_patient_profil(self, patient_id: int, data: dict) -> Patient:
        """Update patient profile records (name, prenom, email, telephone)."""
        patient = Patient.query.get_or_404(patient_id)
        
        if 'nom' in data:
            patient.nom = data['nom']
        if 'prenom' in data:
            patient.prenom = data['prenom']
        if 'email' in data:
            patient.email = data['email']
        if 'telephone' in data:
            patient.telephone = data['telephone']
            
        db.session.commit()
        return patient

    def ajouter_consultation(self, patient_id: int, doctor_id: int, data: dict) -> Consultation:
        """Add an encrypted consultation record to a patient's folder."""
        dossier = Dossier.query.filter_by(patient_id=patient_id).first()
        if not dossier:
            # Auto-create dossier if missing
            dossier = Dossier(patient_id=patient_id, blood_type="")
            db.session.add(dossier)
            db.session.flush()

        enc_symptoms = encrypt_data(data['symptoms'])
        enc_diagnosis = encrypt_data(data['diagnosis'])
        enc_notes = encrypt_data(data.get('notes', ''))

        consult = Consultation(
            dossier_id=dossier.id,
            medecin_id=doctor_id,
            symptoms=enc_symptoms,
            diagnosis=enc_diagnosis,
            notes=enc_notes
        )
        db.session.add(consult)
        db.session.commit()
        return consult

    def get_consultations_history(self, patient_id: int, viewer_id: int, user_role: str) -> list:
        """Retrieve the decrypted consultations history list."""
        if user_role == 'patient' and viewer_id != patient_id:
            raise ValueError("Accès refusé")

        dossier = Dossier.query.filter_by(patient_id=patient_id).first()
        if not dossier:
            return []

        history = []
        for consult in dossier.consultations:
            c_dict = consult.to_dict()
            c_dict['symptoms'] = decrypt_data(consult.symptoms) if consult.symptoms else ""
            c_dict['diagnosis'] = decrypt_data(consult.diagnosis) if consult.diagnosis else ""
            c_dict['notes'] = decrypt_data(consult.notes) if consult.notes else ""
            c_dict['prescriptions'] = [presc.to_dict() for presc in consult.prescriptions]
            history.append(c_dict)

        return history

    def ajouter_prescription(self, patient_id: int, doctor_id: int, data: dict) -> Prescription:
        """Create a prescription and attach items. Must look up latest consultation."""
        dossier = Dossier.query.filter_by(patient_id=patient_id).first()
        if not dossier or not dossier.consultations:
            raise ValueError("Aucune consultation enregistrée pour ce patient. Créez d'abord une consultation.")

        # Get doctor's latest consultation for this patient
        consult = Consultation.query.filter_by(dossier_id=dossier.id, medecin_id=doctor_id).order_by(Consultation.consultation_date.desc()).first()
        if not consult:
            raise ValueError("Vous devez être l'auteur d'une consultation pour lui prescrire une ordonnance.")

        prescription = Prescription(
            consultation_id=consult.id,
            status='active'
        )
        db.session.add(prescription)
        db.session.flush()

        for item_data in data['items']:
            item = PrescriptionItem(
                prescription_id=prescription.id,
                drug_name=item_data['drug_name'],
                dosage=item_data['dosage'],
                duration=item_data['duration']
            )
            db.session.add(item)

        db.session.commit()
        return prescription

    def ajouter_examen(self, patient_id: int, doctor_id: int, data: dict) -> Examen:
        """Record an encrypted exam/lab result in a patient's dossier."""
        dossier = Dossier.query.filter_by(patient_id=patient_id).first()
        if not dossier:
            dossier = Dossier(patient_id=patient_id, blood_type="")
            db.session.add(dossier)
            db.session.flush()

        enc_results = encrypt_data(data['resultats'])

        # Check if prescriber is provided, otherwise set to current doctor
        prescrit_par = data.get('prescrit_par', doctor_id)

        examen = Examen(
            dossier_id=dossier.id,
            type_examen=data['type_examen'],
            resultats=enc_results,
            prescrit_par=prescrit_par,
            effectue_par=doctor_id
        )
        db.session.add(examen)
        db.session.commit()
        return examen

    def get_vaccins(self, patient_id: int) -> list:
        """List vaccinations."""
        vaccins = Vaccin.query.filter_by(patient_id=patient_id).all()
        return [v.to_dict() for v in vaccins]

    def ajouter_constantes(self, patient_id: int, staff_id: int, data: dict) -> ConstantesVitales:
        """Record patient's vital signs constants."""
        # Clean/parse date if provided
        date_mesure = datetime.utcnow()
        if 'date_mesure' in data and data['date_mesure']:
            try:
                date_mesure = datetime.fromisoformat(data['date_mesure'])
            except ValueError:
                pass

        constantes = ConstantesVitales(
            patient_id=patient_id,
            tension_arterielle=data.get('tension_arterielle'),
            temperature=data.get('temperature'),
            pouls=data.get('pouls'),
            poids=data.get('poids'),
            taille=data.get('taille'),
            sp_o2=data.get('sp_o2'),
            enregistre_par=staff_id,
            date_mesure=date_mesure
        )
        db.session.add(constantes)
        db.session.commit()
        return constantes
