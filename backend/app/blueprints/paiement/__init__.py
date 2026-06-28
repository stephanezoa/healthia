# app/blueprints/paiement/__init__.py
from flask import Blueprint

paiement_bp = Blueprint('paiement', __name__, url_prefix='/api/v1/paiement')

from app.blueprints.paiement import routes  # noqa
