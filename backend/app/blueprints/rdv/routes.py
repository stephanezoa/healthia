# app/blueprints/rdv/routes.py
from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.blueprints.rdv import rdv_bp
from app.blueprints.rdv.services import RendezVousService
from app.blueprints.rdv.schemas import CreateAppointmentSchema
from app.blueprints.auth.models import Role
from app.blueprints.rdv.models import RendezVous
from app.middleware.jwt_middleware import roles_requis
from app.middleware.audit_logger import log_access
from marshmallow import ValidationError

@rdv_bp.route('/create', methods=['POST'])
@jwt_required()
@roles_requis(Role.PATIENT, Role.SECRETAIRE, Role.MEDECIN, Role.INFIRMIER, Role.ADMIN, Role.SUPER_ADMIN)
@log_access(ressource='RDV', action='CREATE')
def create():
    """Schedule a new appointment.
    ---
    tags:
      - RDV
    responses:
      201:
        description: Created
    """
    identity = get_jwt_identity()
    user_id = identity.get('id')
    role = identity.get('role')

    data = request.get_json() or {}
    schema = CreateAppointmentSchema()

    try:
        validated_data = schema.load(data)
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    patient_id = validated_data.get('patient_id')
    medecin_id = validated_data.get('medecin_id')
    appointment_date = validated_data.get('appointment_date')
    reason = validated_data.get('reason', '')

    # Patient can only schedule appointments for themselves
    if role == Role.PATIENT and patient_id != user_id:
        return jsonify({"error": "Accès refusé : vous ne pouvez planifier des rendez-vous que pour vous-même"}), 403

    result = RendezVousService.schedule_appointment(
        patient_id=patient_id,
        medecin_id=medecin_id,
        appointment_date=appointment_date,
        reason=reason
    )

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result), 201


@rdv_bp.route('/patient/<int:patient_id>', methods=['GET'])
@jwt_required()
@roles_requis(Role.PATIENT, Role.MEDECIN)
@log_access(ressource='RDV', action='VIEW_PATIENT_APPOINTMENTS')
def get_patient_appointments(patient_id):
    """Retrieve list of appointments for a patient.
    ---
    tags:
      - RDV
    responses:
      200:
        description: Success
    """
    identity = get_jwt_identity()
    user_id = identity.get('id')
    role = identity.get('role')

    # Patient can only retrieve their own appointments
    if role == Role.PATIENT and patient_id != user_id:
        return jsonify({"error": "Accès refusé : vous ne pouvez consulter que vos propres rendez-vous"}), 403

    appointments = RendezVousService.get_patient_appointments(patient_id)
    return jsonify(appointments), 200


@rdv_bp.route('/medecin/<int:medecin_id>', methods=['GET'])
@jwt_required()
@roles_requis(Role.MEDECIN)
@log_access(ressource='RDV', action='VIEW_MEDECIN_AGENDA')
def get_medecin_appointments(medecin_id):
    """Retrieve agenda for a doctor.
    ---
    tags:
      - RDV
    responses:
      200:
        description: Success
    """
    # Note: Only médecins can view agendas.
    appointments = RendezVousService.get_medecin_appointments(medecin_id)
    return jsonify(appointments), 200


@rdv_bp.route('/<int:rdv_id>/annuler', methods=['PUT'])
@jwt_required()
@roles_requis(Role.PATIENT, Role.MEDECIN)
@log_access(ressource='RDV', action='CANCEL')
def cancel(rdv_id):
    """Cancel an appointment.
    ---
    tags:
      - RDV
    responses:
      200:
        description: Success
    """
    identity = get_jwt_identity()
    user_id = identity.get('id')
    role = identity.get('role')

    rdv = RendezVous.query.get(rdv_id)
    if not rdv:
        return jsonify({"error": "Rendez-vous introuvable"}), 404

    # Patient can only cancel their own appointments
    if role == Role.PATIENT and rdv.patient_id != user_id:
        return jsonify({"error": "Accès refusé : vous ne pouvez annuler que vos propres rendez-vous"}), 403

    # For doctors, any doctor can cancel (or associated doctor). We allow any doctor since role is MEDECIN.
    cancelled_rdv = RendezVousService.cancel_appointment(rdv_id)
    if not cancelled_rdv:
        return jsonify({"error": "Erreur lors de l'annulation"}), 400

    return jsonify({"status": "success", "appointment": cancelled_rdv.to_dict()}), 200


@rdv_bp.route('/<int:rdv_id>/confirmer', methods=['PUT'])
@jwt_required()
@roles_requis(Role.MEDECIN)
@log_access(ressource='RDV', action='CONFIRM')
def confirm(rdv_id):
    """Confirm an appointment.
    ---
    tags:
      - RDV
    responses:
      200:
        description: Success
    """
    rdv = RendezVous.query.get(rdv_id)
    if not rdv:
        return jsonify({"error": "Rendez-vous introuvable"}), 404

    confirmed_rdv = RendezVousService.confirm_appointment(rdv_id)
    if not confirmed_rdv:
        return jsonify({"error": "Erreur lors de la confirmation"}), 400

    return jsonify({"status": "success", "appointment": confirmed_rdv.to_dict()}), 200


@rdv_bp.route('/today', methods=['GET'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.INFIRMIER, Role.SECRETAIRE, Role.ADMIN, Role.SUPER_ADMIN)
def rdv_today():
    """Agenda du jour — RDV planifiés pour aujourd'hui.
    ---
    tags:
      - RDV
    responses:
      200:
        description: Liste des RDV du jour
    """
    from datetime import date
    from app.extensions import db
    identity = get_jwt_identity()
    role = identity.get('role')
    medecin_id = identity.get('id')

    today = date.today()
    query = RendezVous.query.filter(
        db.func.date(RendezVous.appointment_date) == today
    )
    # Médecin ne voit que son agenda
    if role == Role.MEDECIN:
        query = query.filter(RendezVous.medecin_id == medecin_id)

    rdvs = query.order_by(RendezVous.appointment_date).all()
    return jsonify({
        'date': today.isoformat(),
        'total': len(rdvs),
        'rdv': [r.to_dict() for r in rdvs]
    }), 200


@rdv_bp.route('/list', methods=['GET'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.INFIRMIER, Role.SECRETAIRE, Role.ADMIN, Role.SUPER_ADMIN)
def list_all_rdv():
    """Liste paginée de tous les RDV.
    ---
    tags:
      - RDV
    responses:
      200:
        description: Liste paginée
    """
    from app.extensions import db
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    statut = request.args.get('statut')

    identity = get_jwt_identity()
    role = identity.get('role')

    query = RendezVous.query
    if statut:
        query = query.filter(RendezVous.statut == statut)
    if role == Role.MEDECIN:
        query = query.filter(RendezVous.medecin_id == identity.get('id'))

    pagination = query.order_by(RendezVous.appointment_date.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return jsonify({
        'rdv': [r.to_dict() for r in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'page': page,
    }), 200
