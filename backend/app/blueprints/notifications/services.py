# app/blueprints/notifications/services.py
from datetime import datetime, date, timedelta
from app.extensions import db
from app.blueprints.auth.models import User, Role
from app.blueprints.rdv.models import RendezVous
from app.blueprints.pharmacie.models import Stock
from sqlalchemy import or_

class NotificationService:
    
    @staticmethod
    def get_notifications_for_user(user_id):
        """
        Dynamically gather notifications based on user role and data.
        Returns a list of notifications.
        """
        user = User.query.get(user_id)
        if not user:
            return []
            
        notifications = []
        today = date.today()
        now = datetime.now()
        
        # --- Notifications Patient ---
        if user.role == Role.PATIENT:
            # RDV à venir
            upcoming_rdv = RendezVous.query.filter(
                RendezVous.patient_id == user.id,
                RendezVous.appointment_date >= now,
                RendezVous.appointment_date <= now + timedelta(days=7),
                RendezVous.status.in_(['scheduled', 'confirmed'])
            ).all()
            
            for rdv in upcoming_rdv:
                status_text = "confirmé" if rdv.status == "confirmed" else "planifié"
                notifications.append({
                    "id": f"rdv_{rdv.id}",
                    "type": "rdv_rappel",
                    "title": "Rappel de Rendez-vous",
                    "message": f"Vous avez un RDV {status_text} le {rdv.appointment_date.strftime('%d/%m/%Y \u00e0 %H:%M')}.",
                    "date": rdv.created_at.isoformat(),
                    "read": False
                })
                
        # --- Notifications Medecin / Infirmier ---
        elif user.role in (Role.MEDECIN, Role.INFIRMIER):
            # RDV en attente aujourd'hui ou demain
            pending_rdv = RendezVous.query.filter(
                RendezVous.medecin_id == user.id,
                RendezVous.appointment_date >= now,
                RendezVous.appointment_date <= now + timedelta(days=2),
                RendezVous.status == 'scheduled'
            ).all()
            
            for rdv in pending_rdv:
                patient_name = f"{rdv.patient.prenom} {rdv.patient.nom}" if rdv.patient else "Patient inconnu"
                notifications.append({
                    "id": f"rdv_{rdv.id}",
                    "type": "rdv_pending",
                    "title": "RDV à confirmer",
                    "message": f"RDV en attente de confirmation pour {patient_name} le {rdv.appointment_date.strftime('%d/%m/%Y \u00e0 %H:%M')}.",
                    "date": rdv.created_at.isoformat(),
                    "read": False
                })

        # --- Notifications Pharmacien / Admin ---
        if user.role in (Role.PHARMACIEN, Role.ADMIN, Role.SUPER_ADMIN):
            # Alertes de stock
            low_stocks = Stock.query.filter(Stock.quantity <= Stock.threshold).all()
            for stock in low_stocks:
                if stock.quantity == 0:
                    notifications.append({
                        "id": f"stock_{stock.id}",
                        "type": "stock_rupture",
                        "title": "Rupture de stock",
                        "message": f"Le médicament {stock.medicament.name if stock.medicament else 'Inconnu'} est en rupture de stock.",
                        "date": stock.updated_at.isoformat() if stock.updated_at else now.isoformat(),
                        "read": False
                    })
                else:
                    notifications.append({
                        "id": f"stock_{stock.id}",
                        "type": "stock_faible",
                        "title": "Stock faible",
                        "message": f"Le médicament {stock.medicament.name if stock.medicament else 'Inconnu'} a atteint son seuil d'alerte ({stock.quantity} restants).",
                        "date": stock.updated_at.isoformat() if stock.updated_at else now.isoformat(),
                        "read": False
                    })

        # Sort notifications by date descending
        notifications.sort(key=lambda x: x['date'], reverse=True)
        return notifications
