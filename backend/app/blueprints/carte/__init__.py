# app/blueprints/carte/__init__.py
from flask import Blueprint

carte_bp = Blueprint('carte', __name__, url_prefix='/api/v1/carte')

from app.blueprints.carte import routes  # noqa
