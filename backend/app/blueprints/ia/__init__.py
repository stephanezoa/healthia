# app/blueprints/ia/__init__.py
from flask import Blueprint

ia_bp = Blueprint('ia', __name__, url_prefix='/api/v1/ia')

from app.blueprints.ia import routes  # noqa
