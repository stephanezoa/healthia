# app/blueprints/rdv/services.py
from datetime import datetime, timedelta
from app.extensions import db
from app.blueprints.rdv.models import RendezVous
from app.blueprints.auth.models import User, Role
from app.utils.notifications import send_sms_notification

class RendezVousService:

    @staticmethod
    def schedule_appointment(patient_id, medecin_id, appointment_date, reason=""):
        """Schedule a new appointment, verifying roles and conflicts."""
        from app.blueprints.dme.models import Patient

        # Validate patient — accept User(role=patient) OR Patient record
        patient_user = User.query.filter_by(id=patient_id).first()
        patient_record = Patient.query.filter_by(id=patient_id).first()

        if not patient_user and not patient_record:
            return {"error": "Patient introuvable"}

        # Validate doctor role
        medecin = User.query.filter_by(id=medecin_id, role=Role.MEDECIN).first()
        if not medecin:
            return {"error": "Médecin introuvable ou rôle invalide"}

        # Parse date if string
        if isinstance(appointment_date, str):
            try:
                appointment_date = datetime.fromisoformat(appointment_date)
            except ValueError:
                return {"error": "Format de date invalide"}

        # Overlap conflict verification (30 minutes buffer)
        start_buffer = appointment_date - timedelta(minutes=30)
        end_buffer = appointment_date + timedelta(minutes=30)

        conflict = RendezVous.query.filter(
            RendezVous.medecin_id == medecin_id,
            RendezVous.appointment_date.between(start_buffer, end_buffer),
            RendezVous.status.in_(['scheduled', 'confirmed'])
        ).first()

        if conflict:
            return {"error": "Le médecin a déjà un rendez-vous planifié dans cette tranche horaire"}

        # Utilise l'id du User patient si dispo, sinon l'id Patient
        rdv_patient_id = patient_user.id if patient_user else patient_id

        rdv = RendezVous(
            patient_id=rdv_patient_id,
            medecin_id=medecin_id,
            appointment_date=appointment_date,
            reason=reason,
            status='scheduled'
        )

        db.session.add(rdv)
        db.session.commit()

        # Send SMS notification (best-effort)
        try:
            if patient_user and patient_user.telephone:
                send_sms_notification(
                    recipient=patient_user.telephone,
                    message=f"Bonjour, votre RDV est enregistré pour le {appointment_date.strftime('%d/%m/%Y à %H:%M')}."
                )
        except Exception:
            pass

        return {"status": "success", "appointment": rdv.to_dict()}

    @staticmethod
    def get_patient_appointments(patient_id):
        """Retrieve all appointments for a patient."""
        rdvs = RendezVous.query.filter_by(patient_id=patient_id).all()
        return [rdv.to_dict() for rdv in rdvs]

    @staticmethod
    def get_medecin_appointments(medecin_id):
        """Retrieve all appointments for a doctor."""
        rdvs = RendezVous.query.filter_by(medecin_id=medecin_id).all()
        return [rdv.to_dict() for rdv in rdvs]

    @staticmethod
    def cancel_appointment(appointment_id):
        """Cancel an appointment."""
        rdv = RendezVous.query.get(appointment_id)
        if not rdv:
            return None

        rdv.status = 'cancelled'
        db.session.commit()

        # Send SMS notification
        patient = rdv.patient
        recipient = patient.telephone if (patient and patient.telephone) else "patient"
        send_sms_notification(
            recipient=recipient,
            message=f"Votre RDV du {rdv.appointment_date.strftime('%d/%m/%Y à %H:%M')} a été annulé."
        )

        return rdv

    @staticmethod
    def confirm_appointment(appointment_id):
        """Confirm an appointment."""
        rdv = RendezVous.query.get(appointment_id)
        if not rdv:
            return None

        rdv.status = 'confirmed'
        db.session.commit()

        # Send SMS notification
        patient = rdv.patient
        recipient = patient.telephone if (patient and patient.telephone) else "patient"
        send_sms_notification(
            recipient=recipient,
            message=f"Bonjour, votre RDV du {rdv.appointment_date.strftime('%d/%m/%Y à %H:%M')} est confirmé."
        )

        return rdv
