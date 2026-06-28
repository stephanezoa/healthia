# tests/conftest.py
import pytest
from app import create_app
from app.extensions import db as _db
from app.blueprints.auth.models import User, Role
from app.blueprints.carte.models import CarteMedicale


@pytest.fixture(scope='session')
def app():
    app = create_app('testing')
    with app.app_context():
        _db.create_all()
        yield app
        _db.drop_all()


@pytest.fixture(scope='function')
def client(app):
    return app.test_client()


@pytest.fixture
def test_user(app):
    with app.app_context():
        # Clear existing to avoid duplicate issues
        User.query.filter_by(email='medecin@hopital.cm').delete()
        _db.session.commit()
        
        user = User(nom='Dupont', prenom='Jean', email='medecin@hopital.cm', role=Role.MEDECIN)
        user.set_password('Password123!')
        _db.session.add(user)
        _db.session.commit()
        yield user
        # Safe cleanup
        _db.session.rollback()
        from app.blueprints.rdv.models import RendezVous
        from app.blueprints.paiement.models import Facture
        RendezVous.query.filter_by(medecin_id=user.id).delete()
        Facture.query.filter_by(patient_id=user.id).delete()
        _db.session.commit()
        db_user = User.query.filter_by(email='medecin@hopital.cm').first()
        if db_user:
            _db.session.delete(db_user)
            _db.session.commit()


@pytest.fixture
def auth_headers(client, test_user):
    response = client.post('/api/v1/auth/login', json={
        'email': 'medecin@hopital.cm', 'password': 'Password123!'
    })
    token = response.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}


@pytest.fixture
def medecin_headers(auth_headers):
    return auth_headers


@pytest.fixture
def test_carte(app):
    with app.app_context():
        from app.blueprints.dme.models import Patient
        
        # Clear existing
        CarteMedicale.query.filter_by(uid_nfc='04:AB:CD:EF:12:34').delete()
        Patient.query.filter_by(email='patient@hopital.cm').delete()
        User.query.filter_by(email='patient@hopital.cm').delete()
        _db.session.commit()

        # Create patient profile
        patient = Patient(nom='Martin', prenom='Alice', email='patient@hopital.cm')
        _db.session.add(patient)
        _db.session.flush()
        
        # Ensure patient.id is not already taken in users table
        while User.query.get(patient.id) is not None:
            patient.email = None
            _db.session.flush()
            dummy = Patient(nom='Dummy', prenom='Dummy')
            _db.session.add(dummy)
            _db.session.flush()
            patient = Patient(nom='Martin', prenom='Alice', email='patient@hopital.cm')
            _db.session.add(patient)
            _db.session.flush()
        
        # Create corresponding patient user account
        user = User(id=patient.id, nom='Martin', prenom='Alice', email='patient@hopital.cm', role=Role.PATIENT)
        user.set_password('Password123!')
        _db.session.add(user)
        
        # Create active medical card
        carte = CarteMedicale(patient_id=patient.id, uid_nfc='04:AB:CD:EF:12:34')
        _db.session.add(carte)
        _db.session.commit()
        
        yield carte
        
        # Cleanup
        _db.session.rollback()
        from app.blueprints.rdv.models import RendezVous
        from app.blueprints.paiement.models import Facture
        RendezVous.query.filter_by(patient_id=patient.id).delete()
        Facture.query.filter_by(patient_id=patient.id).delete()
        _db.session.commit()
        _db.session.delete(_db.session.merge(carte))
        _db.session.delete(_db.session.merge(user))
        _db.session.delete(_db.session.merge(patient))
        _db.session.commit()


@pytest.fixture
def test_carte_revoquee(app):
    with app.app_context():
        from app.blueprints.dme.models import Patient
        from app.blueprints.carte.models import StatutCarte
        
        # Clear existing
        CarteMedicale.query.filter_by(uid_nfc='04:FF:FF:FF:FF:FF').delete()
        Patient.query.filter_by(email='bob@hopital.cm').delete()
        User.query.filter_by(email='bob@hopital.cm').delete()
        _db.session.commit()

        # Create patient profile
        patient = Patient(nom='Legrand', prenom='Bob', email='bob@hopital.cm')
        _db.session.add(patient)
        _db.session.flush()
        
        # Ensure patient.id is not already taken in users table
        while User.query.get(patient.id) is not None:
            patient.email = None
            _db.session.flush()
            dummy = Patient(nom='Dummy', prenom='Dummy')
            _db.session.add(dummy)
            _db.session.flush()
            patient = Patient(nom='Legrand', prenom='Bob', email='bob@hopital.cm')
            _db.session.add(patient)
            _db.session.flush()
        
        # Create patient user account
        user = User(id=patient.id, nom='Legrand', prenom='Bob', email='bob@hopital.cm', role=Role.PATIENT)
        user.set_password('Password123!')
        _db.session.add(user)
        
        # Create revoked medical card
        carte = CarteMedicale(patient_id=patient.id, uid_nfc='04:FF:FF:FF:FF:FF', statut=StatutCarte.REVOQUEE)
        _db.session.add(carte)
        _db.session.commit()
        
        yield carte
        
        # Cleanup
        _db.session.rollback()
        from app.blueprints.rdv.models import RendezVous
        from app.blueprints.paiement.models import Facture
        RendezVous.query.filter_by(patient_id=patient.id).delete()
        Facture.query.filter_by(patient_id=patient.id).delete()
        _db.session.commit()
        _db.session.delete(_db.session.merge(carte))
        _db.session.delete(_db.session.merge(user))
        _db.session.delete(_db.session.merge(patient))
        _db.session.commit()


@pytest.fixture
def super_admin_user(app):
    with app.app_context():
        User.query.filter_by(email='super@hopital.cm').delete()
        _db.session.commit()
        user = User(nom='Boss', prenom='Super', email='super@hopital.cm', role=Role.SUPER_ADMIN)
        user.set_password('Password123!')
        _db.session.add(user)
        _db.session.commit()
        yield user
        db_user = User.query.filter_by(email='super@hopital.cm').first()
        if db_user:
            _db.session.delete(db_user)
            _db.session.commit()


@pytest.fixture
def super_admin_headers(client, super_admin_user):
    response = client.post('/api/v1/auth/login', json={
        'email': 'super@hopital.cm', 'password': 'Password123!'
    })
    token = response.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}


@pytest.fixture
def admin_user(app):
    with app.app_context():
        User.query.filter_by(email='admin@hopital.cm').delete()
        _db.session.commit()
        user = User(nom='Manager', prenom='Admin', email='admin@hopital.cm', role=Role.ADMIN)
        user.set_password('Password123!')
        _db.session.add(user)
        _db.session.commit()
        yield user
        db_user = User.query.filter_by(email='admin@hopital.cm').first()
        if db_user:
            _db.session.delete(db_user)
            _db.session.commit()


@pytest.fixture
def admin_headers(client, admin_user):
    response = client.post('/api/v1/auth/login', json={
        'email': 'admin@hopital.cm', 'password': 'Password123!'
    })
    token = response.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}


@pytest.fixture
def patient_headers(client, test_carte):
    response = client.post('/api/v1/auth/login', json={
        'email': 'patient@hopital.cm', 'password': 'Password123!'
    })
    token = response.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}


@pytest.fixture
def infirmier_user(app):
    with app.app_context():
        User.query.filter_by(email='infirmier@hopital.cm').delete()
        _db.session.commit()
        user = User(nom='Durand', prenom='Marc', email='infirmier@hopital.cm', role=Role.INFIRMIER)
        user.set_password('Password123!')
        _db.session.add(user)
        _db.session.commit()
        yield user
        db_user = User.query.filter_by(email='infirmier@hopital.cm').first()
        if db_user:
            _db.session.delete(db_user)
            _db.session.commit()


@pytest.fixture
def infirmier_headers(client, infirmier_user):
    response = client.post('/api/v1/auth/login', json={
        'email': 'infirmier@hopital.cm', 'password': 'Password123!'
    })
    token = response.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}


@pytest.fixture
def secretaire_user(app):
    with app.app_context():
        User.query.filter_by(email='secretaire@hopital.cm').delete()
        _db.session.commit()
        user = User(nom='Secretaire', prenom='Sophie', email='secretaire@hopital.cm', role=Role.SECRETAIRE)
        user.set_password('Password123!')
        _db.session.add(user)
        _db.session.commit()
        yield user
        db_user = User.query.filter_by(email='secretaire@hopital.cm').first()
        if db_user:
            _db.session.delete(db_user)
            _db.session.commit()


@pytest.fixture
def secretaire_headers(client, secretaire_user):
    response = client.post('/api/v1/auth/login', json={
        'email': 'secretaire@hopital.cm', 'password': 'Password123!'
    })
    token = response.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}



