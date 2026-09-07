from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app.extensions import db
from app.blueprints.admin.models import Etablissement, Personnel
from app.blueprints.admin.services import (
    create_etablissement, 
    get_establishments, 
    link_user_to_personnel, 
    get_staff_list
)
from app.middleware.jwt_middleware import role_required

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/etablissements', methods=['POST'])
@jwt_required()
@role_required(['admin'])
def register_etablissement():
    """Register a new healthcare facility/pharmacy.
    ---
    tags:
      - Admin
    responses:
      201:
        description: Created
    """
    data = request.get_json() or {}
    name = data.get('name')
    type = data.get('type')
    address = data.get('address')
    phone = data.get('phone')
    email = data.get('email')
    
    if not name or not type:
        return jsonify({"error": "Missing establishment name or type"}), 400
        
    result = create_etablissement(name, type, address, phone, email)
    if "error" in result:
        return jsonify(result), 400
        
    return jsonify(result), 201


@admin_bp.route('/etablissements', methods=['GET'])
@jwt_required()
@role_required(['admin'])
def view_etablissements():
    """List all registered medical facilities.
    ---
    tags:
      - Admin
    responses:
      200:
        description: Success
    """
    facilities = get_establishments()
    return jsonify(facilities), 200


@admin_bp.route('/users', methods=['POST'])
@jwt_required()
@role_required(['admin'])
def register_staff_profile():
    """Link a user account to a personnel profile (specialty, license number).
    ---
    tags:
      - Admin
    responses:
      200:
        description: Success
    """
    data = request.get_json() or {}
    user_id = data.get('user_id')
    etablissement_id = data.get('etablissement_id')
    specialty = data.get('specialty')
    license_number = data.get('license_number')
    
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400
        
    result = link_user_to_personnel(
        user_id=user_id,
        etablissement_id=etablissement_id,
        specialty=specialty,
        license_number=license_number
    )
    
    if "error" in result:
        return jsonify(result), 400
        
    return jsonify(result), 200


@admin_bp.route('/users', methods=['GET'])
@jwt_required()
@role_required(['admin'])
def view_staff():
    """List all medical and administrative personnel.
    ---
    tags:
      - Admin
    responses:
      200:
        description: Success
    """
    staff = get_staff_list()
    return jsonify(staff), 200


# ─── Endpoints manquants ──────────────────────────────────────────────────────

@admin_bp.route('/stats', methods=['GET'])
@jwt_required()
@role_required(['admin', 'super_admin'])
def get_stats():
    """Statistiques globales de la plateforme.
    ---
    tags:
      - Admin
    responses:
      200:
        description: Statistiques
    """
    from app.blueprints.auth.models import User
    from app.blueprints.dme.models import Patient, Consultation, Prescription
    from app.blueprints.rdv.models import RendezVous

    stats = {
        'users': {
            'total': User.query.count(),
            'actifs': User.query.filter_by(actif=True).count(),
            'par_role': {}
        },
        'patients': Patient.query.count(),
        'consultations': Consultation.query.count(),
        'prescriptions': Prescription.query.count(),
        'rdv': {},
        'etablissements': Etablissement.query.count(),
    }

    # Répartition par rôle
    from sqlalchemy import func
    role_counts = db.session.query(User.role, func.count(User.id)).group_by(User.role).all()
    stats['users']['par_role'] = {r: c for r, c in role_counts}

    # RDV par statut
    try:
        rdv_counts = db.session.query(RendezVous.statut, func.count(RendezVous.id)).group_by(RendezVous.statut).all()
        stats['rdv'] = {s: c for s, c in rdv_counts}
    except Exception:
        stats['rdv'] = {}

    return jsonify(stats), 200


@admin_bp.route('/logs', methods=['GET'])
@jwt_required()
@role_required(['admin', 'super_admin'])
def get_logs():
    """Journal d'audit paginé.
    ---
    tags:
      - Admin
    parameters:
      - name: page
        in: query
        type: integer
    responses:
      200:
        description: Logs paginés
    """
    from app.blueprints.auth.models import AuditLog
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 50, type=int)

    pagination = AuditLog.query.order_by(AuditLog.timestamp.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    logs = []
    for log in pagination.items:
        logs.append({
            'id': log.id,
            'user_id': log.user_id,
            'patient_id': log.patient_id,
            'action': log.action,
            'ressource': log.ressource,
            'details': log.details,
            'ip_address': log.ip_address,
            'timestamp': log.timestamp.isoformat(),
        })

    return jsonify({
        'logs': logs,
        'total': pagination.total,
        'pages': pagination.pages,
        'page': page,
        'per_page': per_page,
    }), 200


@admin_bp.route('/users/<int:user_id>/suspend', methods=['PUT'])
@jwt_required()
@role_required(['admin', 'super_admin'])
def suspend_user(user_id):
    """Suspendre un compte utilisateur.
    ---
    tags:
      - Admin
    responses:
      200:
        description: Utilisateur suspendu
    """
    from app.blueprints.auth.models import User
    user = User.query.get_or_404(user_id)
    user.actif = False
    db.session.commit()
    return jsonify({'message': f'Utilisateur {user.email} suspendu', 'user': user.to_dict()}), 200


@admin_bp.route('/users/<int:user_id>/activate', methods=['PUT'])
@jwt_required()
@role_required(['admin', 'super_admin'])
def activate_user(user_id):
    """Activer un compte utilisateur suspendu.
    ---
    tags:
      - Admin
    responses:
      200:
        description: Utilisateur activé
    """
    from app.blueprints.auth.models import User
    user = User.query.get_or_404(user_id)
    user.actif = True
    db.session.commit()
    return jsonify({'message': f'Utilisateur {user.email} activé', 'user': user.to_dict()}), 200
