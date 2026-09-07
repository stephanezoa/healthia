# app/blueprints/dme/routes.py
from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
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


# ─── Endpoints manquants ─────────────────────────────────────────────────────

@dme_bp.route('/search', methods=['GET'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.INFIRMIER, Role.PHARMACIEN, Role.ADMIN, Role.SUPER_ADMIN)
def search_patients():
    """
    GET /api/v1/dme/search?q=terme
    Recherche de patients par nom, prénom ou email.
    ---
    tags:
      - DME
    parameters:
      - name: q
        in: query
        type: string
        required: true
    responses:
      200:
        description: Liste de patients correspondants
    """
    from app.blueprints.dme.models import Patient
    q = request.args.get('q', '').strip()
    if not q or len(q) < 2:
        return jsonify({'patients': [], 'total': 0}), 200

    like = f'%{q}%'
    patients = Patient.query.filter(
        db.or_(
            Patient.nom.ilike(like),
            Patient.prenom.ilike(like),
            Patient.email.ilike(like),
        )
    ).limit(20).all()

    return jsonify({'patients': [p.to_dict() for p in patients], 'total': len(patients)}), 200


@dme_bp.route('/patient', methods=['POST'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.INFIRMIER, Role.ADMIN, Role.SUPER_ADMIN)
@log_access(ressource='DME', action='WRITE')
def create_patient():
    """
    POST /api/v1/dme/patient
    Créer un nouveau patient et son dossier médical.
    ---
    tags:
      - DME
    responses:
      201:
        description: Patient créé
    """
    from app.blueprints.dme.models import Patient, Dossier
    data = request.get_json() or {}
    nom = data.get('nom')
    prenom = data.get('prenom')
    if not nom or not prenom:
        return jsonify({'error': 'nom et prenom sont requis'}), 400

    patient = Patient(
        nom=nom,
        prenom=prenom,
        email=data.get('email'),
        telephone=data.get('telephone'),
    )
    db.session.add(patient)
    db.session.flush()  # get patient.id

    dossier = Dossier(
        patient_id=patient.id,
        blood_type=data.get('blood_type'),
    )
    db.session.add(dossier)
    db.session.commit()

    return jsonify({'patient': patient.to_dict(), 'dossier_id': dossier.id, 'message': 'Patient créé avec succès'}), 201


@dme_bp.route('/admission', methods=['POST'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.INFIRMIER, Role.SECRETAIRE, Role.ADMIN, Role.SUPER_ADMIN)
@log_access(ressource='DME', action='WRITE')
def enregistrer_admission():
    """
    POST /api/v1/dme/admission
    Enregistrer une admission hospitalière.
    ---
    tags:
      - DME
    responses:
      201:
        description: Admission enregistrée
    """
    from app.blueprints.dme.models import Patient, Dossier, Consultation
    from app.utils.crypto import encrypt_data
    data = request.get_json() or {}
    patient_id = data.get('patient_id')
    if not patient_id:
        return jsonify({'error': 'patient_id requis'}), 400

    dossier = Dossier.query.filter_by(patient_id=patient_id).first()
    if not dossier:
        return jsonify({'error': 'Dossier médical introuvable'}), 404

    identity = get_jwt_identity()
    motif = data.get('motif', 'Admission hospitalière')
    consultation = Consultation(
        dossier_id=dossier.id,
        medecin_id=identity['id'],
        symptoms=encrypt_data(motif),
        diagnosis=encrypt_data(data.get('diagnostic_initial', 'En cours d\'évaluation')),
        notes=encrypt_data(data.get('notes', '')),
    )
    db.session.add(consultation)
    db.session.commit()

    return jsonify({'message': 'Admission enregistrée', 'consultation_id': consultation.id}), 201


@dme_bp.route('/<int:patient_id>/transfert', methods=['POST'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.ADMIN, Role.SUPER_ADMIN)
@log_access(ressource='DME', action='WRITE')
def transfert_dossier(patient_id: int):
    """
    POST /api/v1/dme/{patient_id}/transfert
    Transférer le dossier d'un patient vers un autre établissement.
    ---
    tags:
      - DME
    responses:
      200:
        description: Transfert effectué
    """
    from app.blueprints.auth.models import User
    data = request.get_json() or {}
    etablissement_dest_id = data.get('etablissement_dest_id')
    motif = data.get('motif', 'Transfert médical')

    patient_user = User.query.get(patient_id)
    if not patient_user:
        return jsonify({'error': 'Patient introuvable'}), 404

    # Enregistrer le transfert dans l'audit log
    from app.blueprints.auth.models import AuditLog
    identity = get_jwt_identity()
    db.session.add(AuditLog(
        user_id=identity['id'],
        patient_id=patient_id,
        action='TRANSFERT',
        ressource='DME',
        details={
            'vers_etablissement': etablissement_dest_id,
            'motif': motif,
        },
        ip_address=request.remote_addr,
    ))
    db.session.commit()

    return jsonify({
        'message': 'Transfert enregistré avec succès',
        'patient_id': patient_id,
        'vers_etablissement_id': etablissement_dest_id,
        'motif': motif,
    }), 200


@dme_bp.route('/<int:patient_id>/traitements', methods=['GET'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.INFIRMIER, Role.PHARMACIEN, Role.PATIENT, Role.ADMIN)
def get_traitements(patient_id: int):
    """
    GET /api/v1/dme/{patient_id}/traitements
    Retourne les prescriptions (traitements) actives du patient.
    ---
    tags:
      - DME
    responses:
      200:
        description: Liste des traitements actifs
    """
    from app.blueprints.dme.models import Dossier, Prescription, Consultation
    dossier = Dossier.query.filter_by(patient_id=patient_id).first()
    if not dossier:
        return jsonify({'error': 'Dossier introuvable'}), 404

    prescriptions = Prescription.query.join(Consultation).filter(
        Consultation.dossier_id == dossier.id,
        Prescription.status == 'active',
    ).all()

    return jsonify({
        'patient_id': patient_id,
        'traitements': [p.to_dict() for p in prescriptions],
        'total': len(prescriptions),
    }), 200
