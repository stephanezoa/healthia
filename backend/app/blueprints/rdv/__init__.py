# app/blueprints/rdv/__init__.py
from flask import Blueprint

rdv_bp = Blueprint('rdv', __name__, url_prefix='/api/v1/rdv')

from app.blueprints.rdv import routes  # noqa
