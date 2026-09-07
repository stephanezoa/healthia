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


@pharmacie_bp.route('/medicament', methods=['POST'])
@jwt_required()
@role_required(['admin', 'pharmacien'])
def add_medicament():
    """Ajouter un nouveau médicament au catalogue.
    ---
    tags:
      - Pharmacie
    responses:
      201:
        description: Médicament ajouté
    """
    from app.blueprints.pharmacie.models import Medicament
    from app.extensions import db
    data = request.get_json() or {}
    name = data.get('name') or data.get('nom')
    if not name:
        return jsonify({'error': 'name (nom du médicament) requis'}), 400

    existing = Medicament.query.filter(Medicament.name.ilike(name)).first()
    if existing:
        return jsonify({'error': 'Médicament déjà existant', 'medicament': existing.to_dict()}), 409

    med = Medicament(
        name=name,
        compound=data.get('compound'),
        description=data.get('description'),
        price=float(data.get('price', data.get('prix', 0))),
    )
    db.session.add(med)
    db.session.commit()
    return jsonify({'message': 'Médicament créé', 'medicament': med.to_dict()}), 201


@pharmacie_bp.route('/search', methods=['GET'])
@jwt_required()
@role_required(['admin', 'pharmacien', 'medecin', 'infirmier'])
def search_medicament():
    """Rechercher un médicament par nom ou composé actif.
    ---
    tags:
      - Pharmacie
    parameters:
      - name: q
        in: query
        type: string
        required: true
    responses:
      200:
        description: Résultats de recherche
    """
    from app.blueprints.pharmacie.models import Medicament, Stock
    from app.extensions import db
    q = request.args.get('q', '').strip()
    if not q or len(q) < 2:
        return jsonify({'medicaments': [], 'total': 0}), 200

    like = f'%{q}%'
    results = Medicament.query.filter(
        db.or_(
            Medicament.name.ilike(like),
            Medicament.compound.ilike(like),
        )
    ).limit(20).all()

    out = []
    for m in results:
        d = m.to_dict()
        stock = Stock.query.filter_by(medicament_id=m.id).first()
        d['stock'] = stock.quantity if stock else 0
        d['en_rupture'] = (stock.quantity < stock.threshold) if stock else True
        out.append(d)

    return jsonify({'medicaments': out, 'total': len(out)}), 200


@pharmacie_bp.route('/alertes', methods=['GET'])
@jwt_required()
@role_required(['admin', 'pharmacien'])
def alertes_stock():
    """Médicaments en rupture ou stock faible.
    ---
    tags:
      - Pharmacie
    responses:
      200:
        description: Liste des médicaments en alerte
    """
    from app.blueprints.pharmacie.models import Stock
    stocks = Stock.query.all()
    alertes = []
    for s in stocks:
        if s.quantity <= s.threshold:
            d = s.to_dict()
            d['niveau'] = 'rupture' if s.quantity == 0 else 'faible'
            alertes.append(d)
    return jsonify({'alertes': alertes, 'total': len(alertes)}), 200


@pharmacie_bp.route('/liste-medicaments', methods=['GET'])
@jwt_required()
@role_required(['admin', 'pharmacien', 'medecin', 'infirmier'])
def list_medicaments():
    """Liste complète des médicaments avec leur stock.
    ---
    tags:
      - Pharmacie
    responses:
      200:
        description: Catalogue médicaments
    """
    from app.blueprints.pharmacie.models import Medicament, Stock
    meds = Medicament.query.all()
    out = []
    for m in meds:
        d = m.to_dict()
        stock = Stock.query.filter_by(medicament_id=m.id).first()
        d['stock'] = stock.quantity if stock else 0
        d['threshold'] = stock.threshold if stock else 10
        d['en_rupture'] = (stock.quantity <= stock.threshold) if stock else True
        out.append(d)
    return jsonify({'medicaments': out, 'total': len(out)}), 200
