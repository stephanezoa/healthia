# app/blueprints/carte/routes.py
from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.blueprints.carte import carte_bp
from app.blueprints.carte.services import CarteService
from app.blueprints.carte.schemas import CreateCarteSchema, RevoquerCarteSchema, UpdateCarteSchema
from app.middleware.jwt_middleware import roles_requis
from app.blueprints.auth.models import Role

carte_service = CarteService()
create_schema = CreateCarteSchema()
revoquer_schema = RevoquerCarteSchema()
update_schema = UpdateCarteSchema()


@carte_bp.route('/create', methods=['POST'])
@jwt_required()
@roles_requis(Role.SUPER_ADMIN)
def creer_carte():
    """
    POST /api/v1/carte/create
    Crée une nouvelle carte médicale pour un patient.
    ---
    tags:
      - Carte
    responses:
      201:
        description: Created
    """
    errors = create_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = create_schema.load(request.json)
    identity = get_jwt_identity()
    try:
        carte = carte_service.creer_carte(
            patient_id=data['patient_id'],
            uid_nfc=data['uid_nfc'],
            emis_par_id=identity['id'],
            duree_ans=data.get('duree_validite_ans', 3),
        )
        return jsonify({'carte': carte.to_dict(), 'message': 'Carte créée avec succès'}), 201
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@carte_bp.route('/scan/<string:uid_nfc>', methods=['GET'])
@jwt_required()
@roles_requis(Role.MEDECIN, Role.ADMIN, Role.SUPER_ADMIN)
def scanner_carte(uid_nfc: str):
    """
    GET /api/v1/carte/scan/<uid_nfc>
    Lit la carte NFC et retourne le résumé du patient.
    ---
    tags:
      - Carte
    responses:
      200:
        description: Success
    """
    try:
        result = carte_service.scanner_carte(uid_nfc)
        return jsonify(result), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 404


@carte_bp.route('/update/<int:carte_id>', methods=['PUT'])
@jwt_required()
@roles_requis(Role.ADMIN, Role.SUPER_ADMIN)
def modifier_carte(carte_id: int):
    """
    PUT /api/v1/carte/update/<carte_id>
    Met à jour les informations d'une carte médicale (statut, expiration, NFC UID).
    ---
    tags:
      - Carte
    responses:
      200:
        description: Success
    """
    errors = update_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = update_schema.load(request.json)
    try:
        carte = carte_service.modifier_carte(carte_id, data)
        return jsonify({'carte': carte.to_dict(), 'message': 'Carte mise à jour avec succès'}), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@carte_bp.route('/qr/<int:patient_id>', methods=['GET'])
@jwt_required()
def generer_qr(patient_id: int):
    """
    GET /api/v1/carte/qr/<patient_id>
    Génère le QR code de secours pour un patient.
    ---
    tags:
      - Carte
    responses:
      200:
        description: Success
    """
    identity = get_jwt_identity()
    # Un patient ne peut voir que son propre QR
    if identity['role'] == Role.PATIENT and identity['id'] != patient_id:
        return jsonify({'error': 'Accès refusé'}), 403

    try:
        qr_base64 = carte_service.generer_qr_image(patient_id)
        return jsonify({'qr_code_base64': qr_base64}), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 404


@carte_bp.route('/revoke/<int:carte_id>', methods=['DELETE'])
@jwt_required()
@roles_requis(Role.ADMIN, Role.SUPER_ADMIN)
def revoquer_carte(carte_id: int):
    """
    DELETE /api/v1/carte/revoke/<carte_id>
    Révoque une carte médicale (perte, vol).
    ---
    tags:
      - Carte
    responses:
      200:
        description: Success
    """
    errors = revoquer_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = revoquer_schema.load(request.json)
    try:
        carte = carte_service.revoquer_carte(carte_id, motif=data['motif'])
        return jsonify({'carte': carte.to_dict(), 'message': 'Carte révoquée'}), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
