# app/middleware/audit_logger.py
from functools import wraps
from flask import request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app.extensions import db
from app.blueprints.auth.models import AuditLog


def log_access(ressource: str, action: str):
    """
    Décorateur : enregistre chaque accès aux données médicales
    dans la table audit_log (conformité ANTIC).

    Usage :
        @log_access(ressource='DME', action='READ')
        def lire_dossier(patient_id):
            ...
    """
    def decorator(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            result = f(*args, **kwargs)
            try:
                # Silently verify JWT if it hasn't been verified yet
                try:
                    verify_jwt_in_request(optional=True)
                except Exception:
                    pass
                
                identity = get_jwt_identity()
                patient_id = kwargs.get('patient_id')
                db.session.add(AuditLog(
                    user_id=identity.get('id') if identity else None,
                    patient_id=patient_id,
                    action=action,
                    ressource=ressource,
                    ip_address=request.remote_addr,
                    user_agent=request.user_agent.string[:255] if request.user_agent else None,
                    details={
                        'method': request.method,
                        'path': request.path,
                        'kwargs': {k: v for k, v in kwargs.items() if k != 'password'},
                    }
                ))
                db.session.commit()
            except Exception:
                pass  # L'audit ne doit jamais bloquer la réponse
            return result
        return wrapper
    return decorator

def setup_audit_logger(app):
    """No-op logger setups or standard hooks since decorators do the log capture."""
    pass
