from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from celery import Celery
import redis

db = SQLAlchemy()
jwt = JWTManager()
migrate = Migrate()

# Rate limiter setup
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["500 per hour"]
)

redis_client = None
celery_app = Celery('app')

def init_redis(app):
    """Initialize Redis client using app configuration."""
    global redis_client
    redis_url = app.config.get('REDIS_URL', 'redis://localhost:6379/0')
    # Use mock/fake redis or simple redis connection
    # For testing and dev ease, we handle connection exceptions gracefully
    redis_client = redis.Redis.from_url(redis_url, decode_responses=True)
    return redis_client
