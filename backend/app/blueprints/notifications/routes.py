# app/blueprints/notifications/routes.py
from flask import jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.blueprints.notifications import notifications_bp
from app.blueprints.notifications.services import NotificationService
from app.middleware.audit_logger import log_access

@notifications_bp.route('/', methods=['GET'])
@jwt_required()
@log_access(ressource='Notifications', action='LIST_NOTIFICATIONS')
def get_notifications():
    """
    GET /api/v1/notifications
    Récupère les notifications dynamiques pour l'utilisateur connecté.
    ---
    tags:
      - Notifications
    responses:
      200:
        description: Success
    """
    identity = get_jwt_identity()
    user_id = identity['id']
    
    notifications = NotificationService.get_notifications_for_user(user_id)
    
    return jsonify({
        'total': len(notifications),
        'notifications': notifications
    }), 200
