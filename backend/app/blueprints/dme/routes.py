# app/blueprints/dme/routes.py
from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.blueprints.dme import dme_bp
from app.blueprints.dme.services import DmeService
from app.blueprints.dme.schemas import (
    UpdatePatientProfilSchema, 
    CreateConsultationSchema, 
    CreatePrescriptionSchema, 
    CreateExamenSchema, 
    CreateConstantesSchema
)
from app.middleware.jwt_middleware import roles_requis
from app.middleware.audit_logger import log_access
from app.blueprints.auth.models import Role

dme_service = DmeService()
profile_schema = UpdatePatientProfilSchema()
consultation_schema = CreateConsultationSchema()
prescription_schema = CreatePrescriptionSchema()
examen_schema = CreateExamenSchema()
constantes_schema = CreateConstantesSchema()


@dme_bp.route('/<int:patient_id>', methods=['GET'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.PATIENT, Role.ADMIN, Role.SUPER_ADMIN)
@log_access(ressource='DME', action='READ')
def get_dossier(patient_id: int):
    """
    GET /api/v1/dme/{patient_id}
    Lire le dossier médical complet. Les patients ne peuvent lire que leur propre dossier.
    ---
    tags:
      - DME
    responses:
      200:
        description: Success
    """
    identity = get_jwt_identity()
    try:
        dossier = dme_service.get_dossier_complet(
            patient_id=patient_id,
            viewer_id=identity['id'],
            user_role=identity['role']
        )
        return jsonify(dossier), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 403


@dme_bp.route('/<int:patient_id>/profil', methods=['PUT'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.ADMIN, Role.SUPER_ADMIN)
@log_access(ressource='DME', action='WRITE')
def update_profil(patient_id: int):
    """
    PUT /api/v1/dme/{patient_id}/profil
    Mettre à jour le profil d'un patient.
    ---
    tags:
      - DME
    responses:
      200:
        description: Success
    """
    errors = profile_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = profile_schema.load(request.json)
    try:
        patient = dme_service.update_patient_profil(patient_id, data)
        return jsonify({'patient': patient.to_dict(), 'message': 'Profil mis à jour avec succès'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@dme_bp.route('/<int:patient_id>/consultation', methods=['POST'])
@jwt_required()
@roles_requis(Role.MEDECIN)
@log_access(ressource='DME', action='WRITE')
def add_consultation(patient_id: int):
    """
    POST /api/v1/dme/{patient_id}/consultation
    Ajouter une consultation par un médecin.
    ---
    tags:
      - DME
    responses:
      201:
        description: Created
    """
    errors = consultation_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = consultation_schema.load(request.json)
    identity = get_jwt_identity()
    try:
        consult = dme_service.ajouter_consultation(
            patient_id=patient_id,
            doctor_id=identity['id'],
            data=data
        )
        return jsonify({'consultation': consult.to_dict(), 'message': 'Consultation enregistrée'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@dme_bp.route('/<int:patient_id>/consultations', methods=['GET'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.PATIENT)
@log_access(ressource='DME', action='READ')
def get_consultations(patient_id: int):
    """
    GET /api/v1/dme/{patient_id}/consultations
    Historique des consultations du patient.
    ---
    tags:
      - DME
    responses:
      200:
        description: Success
    """
    identity = get_jwt_identity()
    try:
        history = dme_service.get_consultations_history(
            patient_id=patient_id,
            viewer_id=identity['id'],
            user_role=identity['role']
        )
        return jsonify(history), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 403


@dme_bp.route('/<int:patient_id>/prescription', methods=['POST'])
@jwt_required()
@roles_requis(Role.MEDECIN)
@log_access(ressource='DME', action='WRITE')
def add_prescription(patient_id: int):
    """
    POST /api/v1/dme/{patient_id}/prescription
    Créer une ordonnance liée à la dernière consultation du médecin.
    ---
    tags:
      - DME
    responses:
      201:
        description: Created
    """
    errors = prescription_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = prescription_schema.load(request.json)
    identity = get_jwt_identity()
    try:
        presc = dme_service.ajouter_prescription(
            patient_id=patient_id,
            doctor_id=identity['id'],
            data=data
        )
        return jsonify({'prescription': presc.to_dict(), 'message': 'Ordonnance créée'}), 201
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@dme_bp.route('/<int:patient_id>/examen', methods=['POST'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.INFIRMIER)
@log_access(ressource='DME', action='WRITE')
def add_examen(patient_id: int):
    """
    POST /api/v1/dme/{patient_id>/examen
    Ajouter un résultat d'examen médical.
    ---
    tags:
      - DME
    responses:
      201:
        description: Created
    """
    errors = examen_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = examen_schema.load(request.json)
    identity = get_jwt_identity()
    try:
        exam = dme_service.ajouter_examen(
            patient_id=patient_id,
            doctor_id=identity['id'],
            data=data
        )
        return jsonify({'examen': exam.to_dict(), 'message': 'Résultat d\'examen ajouté'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@dme_bp.route('/<int:patient_id>/vaccins', methods=['GET'])
@jwt_required()
@log_access(ressource='DME', action='READ')
def get_vaccins(patient_id: int):
    """
    GET /api/v1/dme/{patient_id}/vaccins
    Visualiser le carnet de vaccination. Ouvert à tous les utilisateurs connectés.
    ---
    tags:
      - DME
    responses:
      200:
        description: Success
    """
    try:
        vaccins = dme_service.get_vaccins(patient_id)
        return jsonify(vaccins), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@dme_bp.route('/<int:patient_id>/constantes', methods=['POST'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.INFIRMIER)
@log_access(ressource='DME', action='WRITE')
def add_constantes(patient_id: int):
    """
    POST /api/v1/dme/{patient_id}/constantes
    Enregistrer les constantes vitales du patient.
    ---
    tags:
      - DME
    responses:
      201:
        description: Created
    """
    errors = constantes_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = constantes_schema.load(request.json)
    identity = get_jwt_identity()
    try:
        const = dme_service.ajouter_constantes(
            patient_id=patient_id,
            staff_id=identity['id'],
            data=data
        )
        return jsonify({'constantes': const.to_dict(), 'message': 'Constantes enregistrées avec succès'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400
