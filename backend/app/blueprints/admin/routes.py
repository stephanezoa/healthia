from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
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
