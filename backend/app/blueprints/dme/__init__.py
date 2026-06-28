# app/blueprints/dme/__init__.py
from flask import Blueprint

dme_bp = Blueprint('dme', __name__, url_prefix='/api/v1/dme')

from app.blueprints.dme import routes  # noqa
