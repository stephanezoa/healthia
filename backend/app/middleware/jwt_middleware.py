# app/middleware/jwt_middleware.py
from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request, get_jwt


def roles_requis(*roles):
    """
    Décorateur RBAC : vérifie que l'utilisateur connecté
    possède au moins un des rôles listés.

    Usage :
        @roles_requis(Role.MEDECIN, Role.ADMIN)
        def ma_route():
            ...
    """
    def decorator(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            identity = get_jwt_identity()

            allowed_roles = roles
            if len(roles) == 1 and isinstance(roles[0], (list, tuple)):
                allowed_roles = roles[0]

            if identity.get('role') not in allowed_roles:
                return jsonify({
                    'error': 'Accès refusé : rôle insuffisant',
                    'roles_requis': list(allowed_roles),
                    'role_actuel': identity.get('role'),
                }), 403

            return f(*args, **kwargs)
        return wrapper
    return decorator


def token_non_revoque():
    """
    Décorateur : vérifie que le token n'a pas été révoqué (logout).
    À combiner avec @jwt_required().
    """
    def decorator(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            jwt_data = get_jwt()
            from app.blueprints.auth.services import AuthService
            auth_service = AuthService()
            if auth_service.is_token_revoked(jwt_data['jti']):
                return jsonify({'error': 'Token révoqué', 'code': 'TOKEN_REVOKED'}), 401
            return f(*args, **kwargs)
        return wrapper
    return decorator


# Compatibility alias for stubs
role_required = roles_requis

