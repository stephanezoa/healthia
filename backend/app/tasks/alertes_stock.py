from app.extensions import celery_app, db
from app.blueprints.pharmacie.models import Stock
from app.utils.notifications import send_sms_notification

@celery_app.task(name='tasks.check_low_stock_levels')
def check_low_stock_levels():
    """
    Scan pharmacy stock records to find items that have fallen 
    below their safety threshold level, and trigger administrative alerts.
    """
    low_stocks = Stock.query.filter(Stock.quantity <= Stock.threshold).all()
    
    if not low_stocks:
        return "No stock shortages detected."
        
    alert_messages = []
    for item in low_stocks:
        med_name = item.medicament.name if item.medicament else "Unknown Drug"
        alert_msg = f"{med_name} (Batch: {item.batch_number}) has {item.quantity} units left (Threshold: {item.threshold})."
        alert_messages.append(alert_msg)
        
    # Aggregate and notify pharmacy manager or administrator
    # In production, we retrieve the admin contact numbers or emails
    summary_message = "Alerte Rupture: " + ", ".join(alert_messages[:3])
    if len(alert_messages) > 3:
        summary_message += f" (+ {len(alert_messages) - 3} autres)"
        
    send_sms_notification(recipient="pharmacy_admin", message=summary_message)
    
    return f"Low stock alert sent. Shortages identified: {len(alert_messages)}"
