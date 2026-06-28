import os
from app import create_app

config_name = os.environ.get('FLASK_ENV', 'dev')
app = create_app(config_name)
print(f"DEBUG: Flask app database URI is {app.config.get('SQLALCHEMY_DATABASE_URI')}", flush=True)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.environ.get('PORT', 5001)))
