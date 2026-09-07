import os
from flask import Flask, jsonify
from flask_cors import CORS
from app.config import config_by_name
from app.extensions import db, jwt, migrate, limiter, init_redis, celery_app
from flasgger import Swagger

def create_app(config_name=None):
    """Application factory for the Flask backend."""
    app = Flask(__name__)
    
    if not config_name:
        config_name = os.environ.get('FLASK_ENV', 'dev')
        
    app.config.from_object(config_by_name.get(config_name, config_by_name['dev']))
    
    # Initialize Extensions
    db.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)
    limiter.init_app(app)
    init_redis(app)

    swagger_config = {
        "headers": [],
        "specs": [
            {
                "endpoint": 'apispec',
                "route": '/apispec.json',
                "rule_filter": lambda rule: True,
                "model_filter": lambda tag: True,
            }
        ],
        "static_url_path": "/flasgger_static",
        "swagger_ui": True,
        "specs_route": "/apidocs/"
    }
    Swagger(app, config=swagger_config, template={
        "info": {
            "title": "Médecine Web App API",
            "description": "API pour l'application Médecine",
            "version": "1.0.0"
        },
        "securityDefinitions": {
            "Bearer": {
                "type": "apiKey",
                "name": "Authorization",
                "in": "header",
                "description": "JWT Authorization header using the Bearer scheme. Example: \"Bearer {token}\""
            }
        },
        "security": [{"Bearer": []}]
    })
    
    # Configure Celery
    init_celery(app)
    
    # JWT Blacklist verification callback
    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(jwt_header, jwt_payload):
        jti = jwt_payload["jti"]
        from app.blueprints.auth.services import AuthService
        return AuthService().is_token_revoked(jti)

    from app.blueprints.auth import auth_bp
    from app.blueprints.carte import carte_bp
    from app.blueprints.dme.routes import dme_bp
    from app.blueprints.rdv import rdv_bp
    from app.blueprints.ia import ia_bp
    from app.blueprints.pharmacie.routes import pharmacie_bp
    from app.blueprints.paiement import paiement_bp
    from app.blueprints.admin.routes import admin_bp
    from app.blueprints.notifications import notifications_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(carte_bp)
    app.register_blueprint(dme_bp)
    app.register_blueprint(rdv_bp)
    app.register_blueprint(ia_bp)
    app.register_blueprint(pharmacie_bp, url_prefix='/api/v1/pharmacie')
    app.register_blueprint(paiement_bp)
    app.register_blueprint(admin_bp, url_prefix='/api/v1/admin')
    app.register_blueprint(notifications_bp)

    # CORS — allow frontend dev server
    CORS(app, resources={r"/api/*": {"origins": ["http://localhost:3000", "http://localhost:5173"]}},
         supports_credentials=True)

    # Global Error Handlers
    @app.errorhandler(404)
    def not_found_error(error):
        return jsonify({"error": "Resource not found", "status": 404}), 404

    @app.errorhandler(500)
    def internal_error(error):
        db.session.rollback()
        return jsonify({"error": "Internal server error", "status": 500}), 500

    @app.route('/')
    def index():
        return jsonify({
            "name": "Médecine Web App API",
            "version": "1.0.0",
            "status": "running"
        })

    return app

def init_celery(app):
    """Bind Celery config and request context to the global Celery app."""
    celery_app.conf.update(
        broker_url=app.config['CELERY_BROKER_URL'],
        result_backend=app.config['CELERY_RESULT_BACKEND'],
        timezone='Africa/Douala',
        task_serializer='json',
        accept_content=['json'],
        result_serializer='json'
    )

    class ContextTask(celery_app.Task):
        def __call__(self, *args, **kwargs):
            with app.app_context():
                return self.run(*args, **kwargs)

    celery_app.Task = ContextTask
