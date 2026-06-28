# tests/unit/test_auth.py
import pytest
from unittest.mock import patch, MagicMock
from app.blueprints.auth.services import AuthService
from app.blueprints.auth.models import User, Role


class TestAuthService:

    def test_login_email_succes(self, client, test_user):
        """Connexion réussie avec email + mot de passe valides."""
        response = client.post('/api/v1/auth/login', json={
            'email': 'medecin@hopital.cm',
            'password': 'Password123!'
        })
        assert response.status_code == 200
        data = response.get_json()
        assert 'access_token' in data
        assert 'refresh_token' in data
        assert data['user']['role'] == Role.MEDECIN

    def test_login_email_echec_mauvais_mdp(self, client, test_user):
        """Connexion échouée avec mauvais mot de passe."""
        response = client.post('/api/v1/auth/login', json={
            'email': 'medecin@hopital.cm',
            'password': 'mauvais-mdp'
        })
        assert response.status_code == 401
        assert 'error' in response.get_json()

    def test_login_email_validation(self, client):
        """Validation : email manquant."""
        response = client.post('/api/v1/auth/login', json={
            'password': 'Password123!'
        })
        assert response.status_code == 422

    def test_login_nfc_carte_valide(self, client, test_carte):
        """Connexion NFC avec carte valide."""
        response = client.post('/api/v1/auth/nfc', json={
            'uid_nfc': '04:AB:CD:EF:12:34'
        })
        assert response.status_code == 200
        assert 'access_token' in response.get_json()

    def test_login_nfc_carte_revoquee(self, client, test_carte_revoquee):
        """Connexion NFC refusée si carte révoquée."""
        response = client.post('/api/v1/auth/nfc', json={
            'uid_nfc': '04:FF:FF:FF:FF:FF'
        })
        assert response.status_code == 401

    def test_logout(self, client, auth_headers):
        """Déconnexion révoque le token."""
        response = client.post('/api/v1/auth/logout', headers=auth_headers)
        assert response.status_code == 200
        # Le token ne devrait plus fonctionner après logout
        response2 = client.get('/api/v1/auth/me', headers=auth_headers)
        assert response2.status_code == 401

    def test_acces_route_protegee_sans_token(self, client):
        """Accès refusé sans token JWT."""
        response = client.get('/api/v1/auth/me')
        assert response.status_code == 401

    def test_rbac_medecin_route_admin(self, client, medecin_headers):
        """Un médecin ne peut pas créer de carte (rôle insuffisant)."""
        response = client.post('/api/v1/carte/create', json={
            'patient_id': 1,
            'uid_nfc': '04:AA:BB:CC:DD:EE',
        }, headers=medecin_headers)
        assert response.status_code == 403

    def test_super_admin_creer_carte_succes(self, client, super_admin_headers):
        """Un super admin peut créer une carte médicale."""
        with client.application.app_context():
            from app.extensions import db as _db
            from app.blueprints.dme.models import Patient
            Patient.query.filter_by(email='creer@hopital.cm').delete()
            _db.session.commit()
            patient = Patient(nom='Testy', prenom='McTest', email='creer@hopital.cm')
            _db.session.add(patient)
            _db.session.commit()
            p_id = patient.id

        response = client.post('/api/v1/carte/create', json={
            'patient_id': p_id,
            'uid_nfc': '04:11:22:33:44:55',
            'duree_validite_ans': 5
        }, headers=super_admin_headers)
        assert response.status_code == 201
        assert response.get_json()['carte']['uid_nfc'] == '04:11:22:33:44:55'


    def test_admin_modifier_carte_succes(self, client, test_carte, admin_headers):
        """Un admin peut modifier une carte médicale."""
        response = client.put(f'/api/v1/carte/update/{test_carte.id}', json={
            'uid_nfc': '04:99:88:77:66:55',
            'statut': 'ACTIVE'
        }, headers=admin_headers)
        assert response.status_code == 200
        assert response.get_json()['carte']['uid_nfc'] == '04:99:88:77:66:55'

    def test_medecin_scanner_carte_succes(self, client, test_carte, medecin_headers):
        """Un médecin peut scanner une carte médicale."""
        response = client.get(f'/api/v1/carte/scan/{test_carte.uid_nfc}', headers=medecin_headers)
        assert response.status_code == 200
        assert 'carte' in response.get_json()

    def test_admin_revoquer_carte_succes(self, client, test_carte, admin_headers):
        """Un admin peut révoquer une carte médicale."""
        response = client.delete(f'/api/v1/carte/revoke/{test_carte.id}', json={
            'motif': 'Perte de la carte physique par le patient'
        }, headers=admin_headers)
        assert response.status_code == 200
        assert response.get_json()['carte']['statut'] == 'REVOQUEE'

