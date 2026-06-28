# app/middleware/rate_limiter.py
from app.extensions import limiter

# Limites spécifiques par route sensible
LOGIN_LIMIT = '10 per minute'
NFC_LIMIT = '30 per minute'
API_GLOBAL_LIMIT = '500 per hour'

def setup_rate_limiter(app):
    """Configuration wrapper. Limits are directly bound using Flask-Limiter decorators in routes."""
    pass
