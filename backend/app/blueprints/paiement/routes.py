# app/blueprints/paiement/routes.py
from flask import request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.blueprints.paiement import paiement_bp
from app.blueprints.paiement.services import PaiementService
from app.blueprints.paiement.schemas import InitiatePaymentSchema
from app.blueprints.auth.models import Role
from app.middleware.jwt_middleware import roles_requis
from app.middleware.audit_logger import log_access
from marshmallow import ValidationError

@paiement_bp.route('/initier', methods=['POST'])
@jwt_required()
@roles_requis(Role.PATIENT, Role.MEDECIN, Role.INFIRMIER, Role.SECRETAIRE, Role.ADMIN, Role.SUPER_ADMIN)
@log_access(ressource='PAIEMENT', action='INITIATE')
def initiate_payment():
    """Initiate a Mobile Money payment.
    ---
    tags:
      - Paiement
    parameters:
      - in: body
        name: body
        schema:
          type: object
          required:
            - phone
            - amount
            - provider
          properties:
            phone:
              type: string
              example: "690000000"
            amount:
              type: integer
              example: 5000
            provider:
              type: string
              example: "OM"
            description:
              type: string
              example: "Consultation"
    responses:
      200:
        description: Payment initiated successfully
      400:
        description: Validation error or payment failure
    """
    identity = get_jwt_identity()
    patient_id = identity.get('id')

    data = request.get_json() or {}
    schema = InitiatePaymentSchema()
    try:
        validated = schema.load(data)
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    phone = validated.get('phone')
    amount = validated.get('amount')
    provider = validated.get('provider')
    description = validated.get('description', '')

    result = PaiementService.initiate_mobile_money_payment(
        patient_id=patient_id,
        phone_number=phone,
        amount=amount,
        provider=provider,
        description=description
    )

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result), 200


@paiement_bp.route('/callback', methods=['POST'])
@log_access(ressource='PAIEMENT', action='CALLBACK')
def payment_callback():
    """Webhook callback for transaction operators.
    ---
    tags:
      - Paiement
    parameters:
      - in: body
        name: body
        schema:
          type: object
    responses:
      200:
        description: Callback processed successfully
      400:
        description: Processing error
    """
    data = request.get_json() or {}
    result = PaiementService.process_payment_callback(data)
    if "error" in result:
        return jsonify(result), 400
    return jsonify(result), 200


@paiement_bp.route('/facture/<int:facture_id>', methods=['GET'])
@jwt_required()
@roles_requis(Role.PATIENT, Role.ADMIN)
@log_access(ressource='PAIEMENT', action='DOWNLOAD_INVOICE')
def download_invoice(facture_id):
    """Download the PDF invoice.
    ---
    tags:
      - Paiement
    parameters:
      - in: path
        name: facture_id
        type: integer
        required: true
        description: ID of the invoice
    responses:
      200:
        description: PDF file of the invoice
      403:
        description: Access denied
      404:
        description: Invoice not found
    """
    identity = get_jwt_identity()
    user_id = identity.get('id')
    role = identity.get('role')

    facture = PaiementService.get_facture_by_id(facture_id)
    if not facture:
        return jsonify({"error": "Facture introuvable"}), 404

    # Patient can only download their own invoice
    if role == Role.PATIENT and facture.patient_id != user_id:
        return jsonify({"error": "Accès refusé : vous ne pouvez télécharger que vos propres factures"}), 403

    buffer = PaiementService.generate_pdf_invoice(facture)
    return send_file(
        buffer,
        as_attachment=True,
        download_name=f"facture_{facture.id}.pdf",
        mimetype='application/pdf'
    )


@paiement_bp.route('/historique/<int:patient_id>', methods=['GET'])
@jwt_required()
@roles_requis(Role.PATIENT, Role.ADMIN)
@log_access(ressource='PAIEMENT', action='VIEW_HISTORY')
def get_payment_history(patient_id):
    """Get payment history of a patient.
    ---
    tags:
      - Paiement
    parameters:
      - in: path
        name: patient_id
        type: integer
        required: true
        description: ID of the patient
    responses:
      200:
        description: A list of payments
      403:
        description: Access denied
    """
    identity = get_jwt_identity()
    user_id = identity.get('id')
    role = identity.get('role')

    # Patient can only view their own history
    if role == Role.PATIENT and patient_id != user_id:
        return jsonify({"error": "Accès refusé : vous ne pouvez consulter que votre propre historique de paiement"}), 403

    history = PaiementService.get_patient_payments_history(patient_id)
    return jsonify(history), 200


@paiement_bp.route('/facture-manuelle', methods=['POST'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.SECRETAIRE, Role.ADMIN, Role.SUPER_ADMIN)
@log_access(ressource='PAIEMENT', action='MANUAL_INVOICE')
def create_manual_invoice():
    """Créer une facture manuelle pour un patient.
    ---
    tags:
      - Paiement
    responses:
      201:
        description: Facture créée
    """
    from app.blueprints.paiement.models import Paiement
    from app.extensions import db
    data = request.get_json() or {}
    patient_id = data.get('patient_id')
    montant = data.get('montant')
    motif = data.get('motif', 'Consultation médicale')

    if not patient_id or not montant:
        return jsonify({'error': 'patient_id et montant sont requis'}), 400

    identity = get_jwt_identity()
    paiement = Paiement(
        patient_id=patient_id,
        montant=float(montant),
        statut='pending',
        methode='especes',
        reference=f'FAC-{patient_id}-{identity["id"]}',
        description=motif,
    )
    db.session.add(paiement)
    db.session.commit()

    return jsonify({
        'message': 'Facture créée avec succès',
        'facture_id': paiement.id,
        'montant': montant,
        'statut': 'pending',
    }), 201


@paiement_bp.route('/stats', methods=['GET'])
@jwt_required()
@roles_requis(Role.ADMIN, Role.SUPER_ADMIN)
def paiement_stats():
    """Statistiques de paiements (admin).
    ---
    tags:
      - Paiement
    responses:
      200:
        description: Stats paiements
    """
    from app.blueprints.paiement.models import Paiement
    from app.extensions import db
    from sqlalchemy import func

    total = db.session.query(func.sum(Paiement.montant)).filter(Paiement.statut == 'success').scalar() or 0
    count_success = Paiement.query.filter_by(statut='success').count()
    count_pending = Paiement.query.filter_by(statut='pending').count()
    count_failed = Paiement.query.filter_by(statut='failed').count()

    return jsonify({
        'total_encaisse': round(total, 2),
        'transactions': {
            'success': count_success,
            'pending': count_pending,
            'failed': count_failed,
        }
    }), 200
