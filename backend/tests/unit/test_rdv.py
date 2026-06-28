# tests/unit/test_rdv.py
import pytest
from datetime import datetime, timedelta
from app.blueprints.auth.models import Role, User
from app.blueprints.rdv.models import RendezVous
from app.extensions import db

@pytest.fixture(autouse=True)
def clean_appointments(app):
    yield
    with app.app_context():
        RendezVous.query.delete()
        db.session.commit()

class TestRdvService:

    def test_create_appointment_patient_self_success(self, client, test_carte, test_user, patient_headers):
        """Un patient peut réserver un rendez-vous pour lui-même."""
        # test_carte has a patient profile & patient user
        # test_user is the doctor (Role.MEDECIN)
        future_date = (datetime.utcnow() + timedelta(days=2)).isoformat()
        response = client.post('/api/v1/rdv/create', json={
            'patient_id': test_carte.patient_id,
            'medecin_id': test_user.id,
            'appointment_date': future_date,
            'reason': 'Consultation générale'
        }, headers=patient_headers)

        assert response.status_code == 201
        data = response.get_json()
        assert data['status'] == 'success'
        assert data['appointment']['patient_id'] == test_carte.patient_id
        assert data['appointment']['medecin_id'] == test_user.id
        assert data['appointment']['status'] == 'scheduled'

    def test_create_appointment_patient_other_forbidden(self, client, test_carte, test_user, patient_headers):
        """Un patient ne peut pas réserver de rendez-vous pour quelqu'un d'autre."""
        future_date = (datetime.utcnow() + timedelta(days=2)).isoformat()
        # Trying to book for patient test_carte.patient_id + 999
        response = client.post('/api/v1/rdv/create', json={
            'patient_id': test_carte.patient_id + 999,
            'medecin_id': test_user.id,
            'appointment_date': future_date,
            'reason': 'Vol de données'
        }, headers=patient_headers)

        assert response.status_code == 403

    def test_create_appointment_secretaire_success(self, client, test_carte, test_user, secretaire_headers):
        """Une secrétaire peut prendre un rendez-vous pour n'importe quel patient."""
        future_date = (datetime.utcnow() + timedelta(days=3)).isoformat()
        response = client.post('/api/v1/rdv/create', json={
            'patient_id': test_carte.patient_id,
            'medecin_id': test_user.id,
            'appointment_date': future_date,
            'reason': 'Suivi annuel'
        }, headers=secretaire_headers)

        assert response.status_code == 201
        assert response.get_json()['status'] == 'success'

    def test_create_appointment_overlap_conflict(self, client, test_carte, test_user, secretaire_headers):
        """On ne peut pas réserver si le médecin a un conflit d'horaire (30 min buffer)."""
        base_time = datetime.utcnow() + timedelta(days=5)
        time1 = base_time.isoformat()
        time2 = (base_time + timedelta(minutes=15)).isoformat() # Conflict!

        # First appointment
        response1 = client.post('/api/v1/rdv/create', json={
            'patient_id': test_carte.patient_id,
            'medecin_id': test_user.id,
            'appointment_date': time1,
            'reason': 'Premier rdv'
        }, headers=secretaire_headers)
        assert response1.status_code == 201

        # Second appointment (overlapping)
        response2 = client.post('/api/v1/rdv/create', json={
            'patient_id': test_carte.patient_id,
            'medecin_id': test_user.id,
            'appointment_date': time2,
            'reason': 'Deuxième rdv'
        }, headers=secretaire_headers)
        assert response2.status_code == 400
        assert "planifié" in response2.get_json()['error'] or "conflit" in response2.get_json()['error'].lower()

    def test_get_patient_appointments_self_success(self, client, test_carte, patient_headers):
        """Un patient peut consulter sa propre liste de rendez-vous."""
        response = client.get(f'/api/v1/rdv/patient/{test_carte.patient_id}', headers=patient_headers)
        assert response.status_code == 200
        assert isinstance(response.get_json(), list)

    def test_get_patient_appointments_other_forbidden(self, client, test_carte, patient_headers):
        """Un patient ne peut pas consulter les rendez-vous d'un autre patient."""
        response = client.get(f'/api/v1/rdv/patient/{test_carte.patient_id + 999}', headers=patient_headers)
        assert response.status_code == 403

    def test_get_patient_appointments_medecin_success(self, client, test_carte, medecin_headers):
        """Un médecin peut voir les rendez-vous d'un patient."""
        response = client.get(f'/api/v1/rdv/patient/{test_carte.patient_id}', headers=medecin_headers)
        assert response.status_code == 200
        assert isinstance(response.get_json(), list)

    def test_get_medecin_appointments_success(self, client, test_user, medecin_headers):
        """Un médecin peut consulter son agenda."""
        response = client.get(f'/api/v1/rdv/medecin/{test_user.id}', headers=medecin_headers)
        assert response.status_code == 200
        assert isinstance(response.get_json(), list)

    def test_get_medecin_appointments_patient_forbidden(self, client, test_user, patient_headers):
        """Un patient ne peut pas consulter l'agenda d'un médecin."""
        response = client.get(f'/api/v1/rdv/medecin/{test_user.id}', headers=patient_headers)
        assert response.status_code == 403

    def test_cancel_appointment_patient_self_success(self, client, test_carte, test_user, patient_headers, app):
        """Un patient peut annuler son propre rendez-vous."""
        with app.app_context():
            rdv = RendezVous(
                patient_id=test_carte.patient_id,
                medecin_id=test_user.id,
                appointment_date=datetime.utcnow() + timedelta(days=1),
                status='scheduled'
            )
            db.session.add(rdv)
            db.session.commit()
            rdv_id = rdv.id

        response = client.put(f'/api/v1/rdv/{rdv_id}/annuler', headers=patient_headers)
        assert response.status_code == 200
        assert response.get_json()['appointment']['status'] == 'cancelled'

    def test_cancel_appointment_patient_other_forbidden(self, client, test_carte, test_user, patient_headers, app):
        """Un patient ne peut pas annuler le rendez-vous d'un autre patient."""
        with app.app_context():
            # Create appointment for some other patient ID
            rdv = RendezVous(
                patient_id=test_carte.patient_id + 999,
                medecin_id=test_user.id,
                appointment_date=datetime.utcnow() + timedelta(days=1),
                status='scheduled'
            )
            db.session.add(rdv)
            db.session.commit()
            rdv_id = rdv.id

        response = client.put(f'/api/v1/rdv/{rdv_id}/annuler', headers=patient_headers)
        assert response.status_code == 403

    def test_cancel_appointment_medecin_success(self, client, test_carte, test_user, medecin_headers, app):
        """Un médecin peut annuler un rendez-vous."""
        with app.app_context():
            rdv = RendezVous(
                patient_id=test_carte.patient_id,
                medecin_id=test_user.id,
                appointment_date=datetime.utcnow() + timedelta(days=1),
                status='scheduled'
            )
            db.session.add(rdv)
            db.session.commit()
            rdv_id = rdv.id

        response = client.put(f'/api/v1/rdv/{rdv_id}/annuler', headers=medecin_headers)
        assert response.status_code == 200
        assert response.get_json()['appointment']['status'] == 'cancelled'

    def test_confirm_appointment_medecin_success(self, client, test_carte, test_user, medecin_headers, app):
        """Un médecin peut confirmer un rendez-vous."""
        with app.app_context():
            rdv = RendezVous(
                patient_id=test_carte.patient_id,
                medecin_id=test_user.id,
                appointment_date=datetime.utcnow() + timedelta(days=1),
                status='scheduled'
            )
            db.session.add(rdv)
            db.session.commit()
            rdv_id = rdv.id

        response = client.put(f'/api/v1/rdv/{rdv_id}/confirmer', headers=medecin_headers)
        assert response.status_code == 200
        assert response.get_json()['appointment']['status'] == 'confirmed'

    def test_confirm_appointment_patient_forbidden(self, client, test_carte, test_user, patient_headers, app):
        """Un patient ne peut pas confirmer un rendez-vous."""
        with app.app_context():
            rdv = RendezVous(
                patient_id=test_carte.patient_id,
                medecin_id=test_user.id,
                appointment_date=datetime.utcnow() + timedelta(days=1),
                status='scheduled'
            )
            db.session.add(rdv)
            db.session.commit()
            rdv_id = rdv.id

        response = client.put(f'/api/v1/rdv/{rdv_id}/confirmer', headers=patient_headers)
        assert response.status_code == 403
