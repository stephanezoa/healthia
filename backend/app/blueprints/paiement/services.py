# app/blueprints/paiement/services.py
import uuid
import logging
from datetime import datetime
from io import BytesIO
from app.extensions import db
from app.blueprints.paiement.models import Facture
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

logger = logging.getLogger(__name__)

# Mock keys/endpoints for MTN MoMo & Orange Money APIs
PROVIDER_ENDPOINTS = {
    "mtn": "https://api.mtn.com/v1/payments/requesttopay",
    "orange": "https://api.orange.com/v1/payments/momo"
}

class PaiementService:

    @staticmethod
    def initiate_mobile_money_payment(patient_id, phone_number, amount, provider, description=""):
        """
        Initiate a Mobile Money push request and record the pending transaction.
        """
        provider_name = provider.lower().strip()
        if provider_name not in ["mtn", "orange"]:
            return {"error": "Fournisseur de paiement non supporté. Choisissez 'mtn' ou 'orange'."}

        transaction_ref = f"TXN-{uuid.uuid4().hex[:12].upper()}"

        # Create new Invoice / Facture
        facture = Facture(
            patient_id=patient_id,
            montant=amount,
            description=description or f"Paiement Mobile Money via {provider_name.upper()}",
            statut='PENDING',
            reference_paiement=transaction_ref
        )

        db.session.add(facture)
        db.session.commit()

        logger.info(f"Initiating {provider_name.upper()} payment of {amount} FCFA for Patient ID {patient_id}. Ref: {transaction_ref}")

        # Simulate push notification details
        return {
            "status": "pending",
            "message": f"Demande USSD envoyée au {phone_number}. Veuillez valider la transaction sur votre téléphone.",
            "transaction_ref": transaction_ref,
            "facture_id": facture.id,
            "amount": amount,
            "provider": provider_name
        }

    @staticmethod
    def process_payment_callback(data):
        """
        Process callback response from the aggregator webhook.
        """
        transaction_ref = data.get('reference')
        status = data.get('status')  # 'SUCCESSFUL', 'FAILED'

        if not transaction_ref or not status:
            return {"error": "Données de callback invalides"}

        facture = Facture.query.filter_by(reference_paiement=transaction_ref).first()
        if not facture:
            return {"error": f"Facture introuvable pour la référence {transaction_ref}"}

        if status == 'SUCCESSFUL':
            facture.statut = 'PAID'
        else:
            facture.statut = 'FAILED'

        db.session.commit()
        logger.info(f"Callback processed: Transaction {transaction_ref} is now {facture.statut}.")

        return {
            "status": "success",
            "facture_id": facture.id,
            "reference": transaction_ref,
            "statut": facture.statut
        }

    @staticmethod
    def get_patient_payments_history(patient_id):
        """
        Retrieve transaction history for a patient.
        """
        factures = Facture.query.filter_by(patient_id=patient_id).order_by(Facture.created_at.desc()).all()
        return [f.to_dict() for f in factures]

    @staticmethod
    def get_facture_by_id(facture_id):
        """
        Retrieve a specific invoice by ID.
        """
        return Facture.query.get(facture_id)

    @staticmethod
    def generate_pdf_invoice(facture):
        """
        Generate a beautiful PDF invoice using ReportLab and return it as a byte stream.
        """
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=54, leftMargin=54, topMargin=54, bottomMargin=54)
        story = []

        styles = getSampleStyleSheet()
        
        # Styles customization
        title_style = ParagraphStyle(
            'InvoiceTitle',
            parent=styles['Heading1'],
            fontSize=22,
            textColor=colors.HexColor("#2C3E50"),
            spaceAfter=15
        )
        normal_style = styles['Normal']
        normal_bold = ParagraphStyle('NormalBold', parent=normal_style, fontName='Helvetica-Bold')
        
        # Header
        story.append(Paragraph("<b>CENTRE MEDICAL MEDICALIS</b>", ParagraphStyle('CenterHeader', parent=styles['Heading3'], textColor=colors.HexColor("#2980B9"))))
        story.append(Paragraph("Douala, Cameroun | Support: info@medicalis.cm", normal_style))
        story.append(Spacer(1, 15))
        
        story.append(Paragraph(f"FACTURE MEDICALE #{facture.id}", title_style))
        story.append(Spacer(1, 10))

        # Grid Data
        data = [
            [Paragraph("Patient ID", normal_bold), Paragraph(str(facture.patient_id), normal_style)],
            [Paragraph("Nom Patient", normal_bold), Paragraph(facture.patient.prenom + " " + facture.patient.nom if facture.patient else "N/A", normal_style)],
            [Paragraph("Date Émission", normal_bold), Paragraph(facture.created_at.strftime('%d/%m/%Y à %H:%M:%S'), normal_style)],
            [Paragraph("Description", normal_bold), Paragraph(facture.description or "Prestation médicale", normal_style)],
            [Paragraph("Montant Total", normal_bold), Paragraph(f"<b>{facture.montant} FCFA</b>", normal_style)],
            [Paragraph("Réf. Transaction", normal_bold), Paragraph(facture.reference_paiement or "N/A", normal_style)],
            [Paragraph("Statut Paiement", normal_bold), Paragraph(f"<font color='{'green' if facture.statut == 'PAID' else 'orange' if facture.statut == 'PENDING' else 'red'}'><b>{facture.statut}</b></font>", normal_style)]
        ]

        t = Table(data, colWidths=[150, 350])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8F9FA")),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#BDC3C7")),
            ('PADDING', (0,0), (-1,-1), 8),
        ]))
        
        story.append(t)
        story.append(Spacer(1, 25))
        
        story.append(Paragraph("<i>Note : Cette facture est générée numériquement et sert de preuve légale de paiement après validation par l'opérateur.</i>", normal_style))
        
        doc.build(story)
        buffer.seek(0)
        return buffer
