# app/blueprints/auth/routes.py
from flask import request, jsonify
from flask_jwt_extended import (
    jwt_required, get_jwt_identity, get_jwt,
    get_current_user
)
from app.blueprints.auth import auth_bp
from app.blueprints.auth.services import AuthService
from app.blueprints.auth.schemas import (
    LoginSchema, NFCAuthSchema, QRAuthSchema, ChangePasswordSchema
)
from app.extensions import limiter

auth_service = AuthService()
login_schema = LoginSchema()
nfc_schema = NFCAuthSchema()
qr_schema = QRAuthSchema()
change_pw_schema = ChangePasswordSchema()


@auth_bp.route('/login', methods=['POST'])
@limiter.limit('10 per minute')
def login():
    """
    POST /api/v1/auth/login
    Authentification classique email + mot de passe.
    ---
    tags:
      - Auth
    responses:
      200:
        description: Success
    """
    errors = login_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = login_schema.load(request.json)
    try:
        result = auth_service.login_email(
            email=data['email'],
            password=data['password'],
            ip=request.remote_addr,
            user_agent=request.user_agent.string if request.user_agent else '',
        )
        return jsonify(result), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 401


@auth_bp.route('/nfc', methods=['POST'])
@limiter.limit('20 per minute')
def login_nfc():
    """
    POST /api/v1/auth/nfc
    Authentification via scan NFC de la carte médicale.
    Body : { "uid_nfc": "04:AB:CD:EF:12" }
    ---
    tags:
      - Auth
    responses:
      200:
        description: Success
    """
    errors = nfc_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = nfc_schema.load(request.json)
    try:
        result = auth_service.login_nfc(
            uid_nfc=data['uid_nfc'],
            ip=request.remote_addr,
            user_agent=request.user_agent.string if request.user_agent else '',
        )
        return jsonify(result), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 401


@auth_bp.route('/qr', methods=['POST'])
@limiter.limit('10 per minute')
def login_qr():
    """
    POST /api/v1/auth/qr
    Authentification via QR code de secours.
    Body : { "qr_token": "..." }
    ---
    tags:
      - Auth
    responses:
      200:
        description: Success
    """
    errors = qr_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = qr_schema.load(request.json)
    try:
        result = auth_service.login_qr(
            qr_token=data['qr_token'],
            ip=request.remote_addr,
            user_agent=request.user_agent.string if request.user_agent else '',
        )
        return jsonify(result), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 401


@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """
    POST /api/v1/auth/refresh
    Renouveau de l'access token via le refresh token.
    ---
    tags:
      - Auth
    responses:
      200:
        description: Success
    """
    identity = get_jwt_identity()
    try:
        result = auth_service.refresh_token(user_id=identity['id'])
        return jsonify(result), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 401


@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    """
    POST /api/v1/auth/logout
    Révocation du token courant.
    ---
    tags:
      - Auth
    responses:
      200:
        description: Success
    """
    jwt_data = get_jwt()
    identity = get_jwt_identity()
    auth_service.logout(
        jti=jwt_data['jti'],
        user_id=identity['id'],
        token_type=jwt_data['type'],
        expires_at=jwt_data['exp'],
    )
    return jsonify({'message': 'Déconnexion réussie'}), 200


@auth_bp.route('/password', methods=['PUT'])
@jwt_required()
def changer_password():
    """
    PUT /api/v1/auth/password
    Changement de mot de passe.
    ---
    tags:
      - Auth
    responses:
      200:
        description: Success
    """
    errors = change_pw_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422

    data = change_pw_schema.load(request.json)
    identity = get_jwt_identity()
    try:
        auth_service.changer_password(
            user_id=identity['id'],
            ancien=data['ancien_password'],
            nouveau=data['nouveau_password'],
            confirmation=data['confirmation'],
        )
        return jsonify({'message': 'Mot de passe modifié avec succès'}), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    """
    GET /api/v1/auth/me
    Retourne le profil de l'utilisateur connecté.
    ---
    tags:
      - Auth
    responses:
      200:
        description: Success
    """
    from app.blueprints.auth.models import User
    identity = get_jwt_identity()
    user = User.query.get(identity['id'])
    if not user:
        return jsonify({'error': 'Utilisateur introuvable'}), 404
    return jsonify({'user': user.to_dict()}), 200
