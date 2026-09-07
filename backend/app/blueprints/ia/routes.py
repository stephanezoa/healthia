# app/blueprints/ia/routes.py
from flask import request, jsonify
from flask_jwt_extended import jwt_required
from app.blueprints.ia import ia_bp
from app.blueprints.ia.services import IaService
from app.blueprints.ia.schemas import DrugInteractionsSchema, AideDiagnosticSchema
from app.blueprints.auth.models import Role
from app.middleware.jwt_middleware import roles_requis
from app.middleware.audit_logger import log_access
from marshmallow import ValidationError

@ia_bp.route('/interactions', methods=['POST'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.PHARMACIEN)
@log_access(ressource='IA', action='CHECK_INTERACTIONS')
def check_interactions():
    """Verify drug-drug interactions from a submitted list of drugs.
    ---
    tags:
      - IA
    responses:
      200:
        description: Success
    """
    data = request.get_json() or {}
    schema = DrugInteractionsSchema()
    try:
        validated = schema.load(data)
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    analysis = IaService.analyze_drug_interactions(validated.get('drugs'))
    return jsonify(analysis), 200


@ia_bp.route('/alertes/<int:patient_id>', methods=['GET'])
@jwt_required()
@roles_requis(Role.MEDECIN)
@log_access(ressource='IA', action='VIEW_PATIENT_ALERTS')
def check_patient_alerts(patient_id):
    """Retrieve active allergy and drug interactions alerts for a patient based on active prescriptions.
    ---
    tags:
      - IA
    responses:
      200:
        description: Success
    """
    alerts = IaService.get_patient_active_alerts(patient_id)
    if "error" in alerts:
        return jsonify(alerts), 404
    return jsonify(alerts), 200


@ia_bp.route('/aide-diagnostic', methods=['POST'])
@jwt_required()
@roles_requis(Role.MEDECIN)
@log_access(ressource='IA', action='SUGGEST_DIAGNOSIS')
def clinical_guidance():
    """Get diagnostic and recommendation suggestions from symptom description.
    ---
    tags:
      - IA
    responses:
      200:
        description: Success
    """
    data = request.get_json() or {}
    schema = AideDiagnosticSchema()
    try:
        validated = schema.load(data)
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    guidelines = IaService.suggest_diagnoses_from_symptoms(validated.get('symptoms'))
    return jsonify(guidelines), 200


@ia_bp.route('/constantes/<int:patient_id>', methods=['GET'])
@jwt_required()
@roles_requis(Role.MEDECIN)
@log_access(ressource='IA', action='ANALYZE_CONSTANTS_TRENDS')
def check_constants_trends(patient_id):
    """Analyze trends and anomalies in vital signs of a patient.
    ---
    tags:
      - IA
    responses:
      200:
        description: Success
    """
    analysis = IaService.analyze_constants_trends(patient_id)
    return jsonify(analysis), 200

@ia_bp.route('/resume-dossier', methods=['POST'])
@jwt_required()
@roles_requis(Role.MEDECIN)
@log_access(ressource='IA', action='RESUME_DOSSIER')
def generate_resume_dossier():
    """Génère un résumé médical via IA pour un dossier patient.
    ---
    tags:
      - IA
    responses:
      200:
        description: Success
    """
    data = request.get_json() or {}
    patient_id = data.get('patient_id')
    
    if not patient_id:
        return jsonify({"error": "patient_id manquant"}), 400
        
    analysis = IaService.resume_dossier(patient_id)
    if "error" in analysis:
        return jsonify(analysis), 400
        
    return jsonify(analysis), 200
