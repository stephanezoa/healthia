# app/blueprints/auth/routes.py
from flask import request, jsonify
from flask_jwt_extended import (
    jwt_required, get_jwt_identity, get_jwt,
    get_current_user
)
from app.blueprints.auth import auth_bp
from app.blueprints.auth.services import AuthService
from app.blueprints.auth.schemas import (
    LoginSchema, NFCAuthSchema, QRAuthSchema, ChangePasswordSchema,
    RegisterSchema, UpdateProfileSchema
)
from app.extensions import limiter

auth_service = AuthService()
login_schema = LoginSchema()
nfc_schema = NFCAuthSchema()
qr_schema = QRAuthSchema()
change_pw_schema = ChangePasswordSchema()
register_schema = RegisterSchema()
update_profile_schema = UpdateProfileSchema()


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


@auth_bp.route('/me', methods=['PUT'])
@jwt_required()
def update_me():
    """
    PUT /api/v1/auth/me
    Met à jour le profil de l'utilisateur connecté.
    ---
    tags:
      - Auth
    responses:
      200:
        description: Success
    """
    errors = update_profile_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422
    data = update_profile_schema.load(request.json)
    identity = get_jwt_identity()
    try:
        result = auth_service.update_profile(user_id=identity['id'], data=data)
        return jsonify({'user': result, 'message': 'Profil mis à jour'}), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@auth_bp.route('/register', methods=['POST'])
@limiter.limit('5 per minute')
def register():
    """
    POST /api/v1/auth/register
    Inscription d'un nouvel utilisateur (rôle patient par défaut).
    ---
    tags:
      - Auth
    responses:
      201:
        description: Created
    """
    errors = register_schema.validate(request.json or {})
    if errors:
        return jsonify({'errors': errors}), 422
    data = register_schema.load(request.json)
    try:
        result = auth_service.register(
            nom=data['nom'],
            prenom=data['prenom'],
            email=data['email'],
            password=data['password'],
            role=data.get('role', 'patient'),
            telephone=data.get('telephone'),
        )
        return jsonify(result), 201
    except ValueError as e:
        return jsonify({'error': str(e)}), 409


@auth_bp.route('/me/dashboard', methods=['GET'])
@jwt_required()
def dashboard():
    """
    GET /api/v1/auth/me/dashboard
    Tableau de bord personnalisé selon le rôle.
    ---
    tags:
      - Auth
    responses:
      200:
        description: Données du tableau de bord
    """
    from app.blueprints.auth.models import User
    from app.blueprints.dme.models import Consultation, Patient
    from app.blueprints.rdv.models import RendezVous
    from app.extensions import db
    from datetime import date

    identity = get_jwt_identity()
    user = User.query.get(identity['id'])
    if not user:
        return jsonify({'error': 'Utilisateur introuvable'}), 404

    role = user.role
    today = date.today()
    dash = {'user': user.to_dict(), 'role': role}

    if role in ('medecin', 'infirmier'):
        rdv_today = RendezVous.query.filter(
            RendezVous.medecin_id == user.id,
            db.func.date(RendezVous.appointment_date) == today,
        ).count()
        consultations = Consultation.query.filter_by(medecin_id=user.id)\
            .order_by(Consultation.consultation_date.desc()).limit(5).all()
        patient_ids = db.session.query(Consultation.dossier_id)\
            .filter_by(medecin_id=user.id).distinct().count()
        dash['dashboard'] = {
            'rdv_aujourd_hui': rdv_today,
            'patients_suivis': patient_ids,
            'dernieres_consultations': [c.to_dict() for c in consultations],
        }

    elif role in ('admin', 'super_admin'):
        from app.blueprints.pharmacie.models import Stock
        from app.blueprints.paiement.models import Paiement
        from sqlalchemy import func
        dash['dashboard'] = {
            'utilisateurs_actifs': User.query.filter_by(actif=True).count(),
            'patients_total': Patient.query.count(),
            'consultations_total': Consultation.query.count(),
            'rdv_en_attente': RendezVous.query.filter_by(statut='pending').count(),
            'alertes_stock': Stock.query.filter(Stock.quantity <= Stock.threshold).count(),
            'revenus_total': db.session.query(func.sum(Paiement.montant))
                                .filter_by(statut='success').scalar() or 0,
        }

    elif role == 'pharmacien':
        from app.blueprints.pharmacie.models import Stock, Medicament
        ruptures = Stock.query.filter(Stock.quantity == 0).count()
        stock_faible = Stock.query.filter(
            Stock.quantity > 0, Stock.quantity <= Stock.threshold
        ).count()
        dash['dashboard'] = {
            'medicaments_total': Medicament.query.count(),
            'ruptures': ruptures,
            'stock_faible': stock_faible,
        }

    elif role == 'patient':
        rdvs = RendezVous.query.filter_by(patient_id=user.id)\
            .order_by(RendezVous.appointment_date.desc()).limit(5).all()
        dash['dashboard'] = {
            'prochains_rdv': [r.to_dict() for r in rdvs],
        }

    return jsonify(dash), 200


@auth_bp.route('/users', methods=['GET'])
@jwt_required()
def list_users():
    """
    GET /api/v1/auth/users
    Liste des utilisateurs (admin seulement).
    ---
    tags:
      - Auth
    responses:
      200:
        description: Liste utilisateurs
    """
    from app.blueprints.auth.models import User
    identity = get_jwt_identity()
    if identity.get('role') not in ('admin', 'super_admin'):
        return jsonify({'error': 'Accès refusé'}), 403

    page = request.args.get('page', 1, type=int)
    role_filter = request.args.get('role')
    query = User.query
    if role_filter:
        query = query.filter_by(role=role_filter)
    pagination = query.order_by(User.created_at.desc()).paginate(
        page=page, per_page=20, error_out=False
    )
    return jsonify({
        'users': [u.to_dict() for u in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'page': page,
    }), 200
