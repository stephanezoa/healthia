from datetime import datetime, timedelta
from app.extensions import celery_app, db
from app.blueprints.rdv.models import RendezVous
from app.utils.notifications import send_sms_notification

@celery_app.task(name='tasks.send_appointment_reminders_24h')
def send_appointment_reminders_24h():
    """
    Query database for scheduled appointments happening in the next 24 hours,
    and send SMS reminders to the respective patients.
    """
    now = datetime.utcnow()
    tomorrow = now + timedelta(hours=24)
    
    # Fetch scheduled appointments within the 24-hour window
    upcoming_appointments = RendezVous.query.filter(
        RendezVous.appointment_date.between(now, tomorrow),
        RendezVous.status == 'scheduled'
    ).all()
    
    reminders_sent = 0
    for rdv in upcoming_appointments:
        patient = rdv.patient
        medecin = rdv.medecin
        
        if patient and medecin:
            time_str = rdv.appointment_date.strftime('%d/%m/%Y à %H:%M')
            sms_body = (
                f"Rappel: Bonjour {patient.username}, votre RDV avec le Dr. {medecin.username} "
                f"est programmé pour demain le {time_str}."
            )
            # Send notification
            # In production, we would use patient.phone, using patient.username for mock
            send_sms_notification(recipient=patient.username, message=sms_body)
            reminders_sent += 1
            
    return f"Successfully sent {reminders_sent} appointment reminders."
