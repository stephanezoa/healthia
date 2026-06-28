from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.blueprints.pharmacie.services import (
    get_inventory, 
    add_stock, 
    validate_prescription_status, 
    dispense_drugs
)
from app.middleware.jwt_middleware import role_required

pharmacie_bp = Blueprint('pharmacie', __name__)

@pharmacie_bp.route('/stock', methods=['GET'])
@jwt_required()
@role_required(['admin', 'pharmacien', 'medecin'])
def view_stock():
    """Retrieve pharmacy stock inventory levels.
    ---
    tags:
      - Pharmacie
    responses:
      200:
        description: Success
    """
    inventory = get_inventory()
    return jsonify(inventory), 200


@pharmacie_bp.route('/stock', methods=['POST'])
@jwt_required()
@role_required(['admin', 'pharmacien'])
def update_stock():
    """Add or update stock items in inventory.
    ---
    tags:
      - Pharmacie
    responses:
      200:
        description: Success
    """
    data = request.get_json() or {}
    medicament_id = data.get('medicament_id')
    quantity = data.get('quantity')
    threshold = data.get('threshold', 10)
    batch_number = data.get('batch_number')
    expiry_date = data.get('expiry_date')
    
    if not medicament_id or quantity is None:
        return jsonify({"error": "Missing medicament_id or quantity"}), 400
        
    result = add_stock(
        medicament_id=medicament_id,
        quantity=quantity,
        threshold=threshold,
        batch_number=batch_number,
        expiry_date_str=expiry_date
    )
    
    if "error" in result:
        return jsonify(result), 400
        
    return jsonify(result), 200


@pharmacie_bp.route('/valider/<int:prescription_id>', methods=['GET'])
@jwt_required()
@role_required(['admin', 'pharmacien'])
def check_prescription(prescription_id):
    """Validate active status of a patient's prescription.
    ---
    tags:
      - Pharmacie
    responses:
      200:
        description: Success
    """
    result = validate_prescription_status(prescription_id)
    if not result["valid"]:
        return jsonify({"valid": False, "error": result["error"]}), 400
        
    return jsonify(result), 200


@pharmacie_bp.route('/dispenser', methods=['POST'])
@jwt_required()
@role_required(['admin', 'pharmacien'])
def dispense():
    """Dispense prescription medications and deduct items from inventory stocks.
    ---
    tags:
      - Pharmacie
    responses:
      200:
        description: Success
    """
    identity = get_jwt_identity()
    pharmacist_id = identity.get('id') if isinstance(identity, dict) else int(identity)
    data = request.get_json() or {}
    prescription_id = data.get('prescription_id')
    
    if not prescription_id:
        return jsonify({"error": "Missing prescription_id"}), 400
        
    result = dispense_drugs(prescription_id, pharmacist_id)
    if "error" in result:
        return jsonify(result), 400
        
    return jsonify(result), 200
