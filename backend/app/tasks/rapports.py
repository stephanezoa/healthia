from datetime import datetime, timedelta
from app.extensions import celery_app, db
from app.blueprints.dme.models import Consultation, Prescription
from app.blueprints.pharmacie.models import Dispensation

@celery_app.task(name='tasks.generate_weekly_medical_report')
def generate_weekly_medical_report():
    """
    Generate weekly analytical report summarizing consultations volume,
    prescriptions issued, and total pharmacy revenue.
    """
    one_week_ago = datetime.utcnow() - timedelta(days=7)
    
    # Calculate statistics
    consultation_count = Consultation.query.filter(
        Consultation.consultation_date >= one_week_ago
    ).count()
    
    total_prescriptions = Prescription.query.filter(
        Prescription.date_prescribed >= one_week_ago
    ).count()
    
    dispensations = Dispensation.query.filter(
        Dispensation.dispensed_at >= one_week_ago
    ).all()
    
    dispensed_count = len(dispensations)
    total_revenue = sum(disp.cost_total for disp in dispensations)
    
    report_summary = {
        "report_date": datetime.utcnow().isoformat(),
        "period": "Last 7 Days",
        "total_consultations": consultation_count,
        "total_prescriptions_issued": total_prescriptions,
        "total_prescriptions_dispensed": dispensed_count,
        "total_pharmacy_revenue_fcfa": total_revenue
    }
    
    # In a real app, write this dict to a reports database table or generate a ReportLab PDF and email it
    # We log the generated report
    print(f"Weekly Report Compiled: {report_summary}")
    
    return report_summary
