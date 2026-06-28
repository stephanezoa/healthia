# tests/unit/test_ia.py
import pytest
from datetime import datetime, timedelta
from app.blueprints.auth.models import Role, User
from app.blueprints.dme.models import Dossier, Consultation, Prescription, PrescriptionItem, ConstantesVitales
from app.extensions import db
from app.utils.crypto import encrypt_data

class TestIaService:

    def test_check_interactions_success(self, client, medecin_headers):
        """Un médecin peut analyser les interactions médicamenteuses."""
        response = client.post('/api/v1/ia/interactions', json={
            'drugs': ['aspirin', 'warfarin', 'paracetamol']
        }, headers=medecin_headers)

        assert response.status_code == 200
        data = response.get_json()
        assert data['interactions_found'] >= 1
        assert len(data['alerts']) >= 1
        assert data['alerts'][0]['severity'] == 'High'

    def test_check_interactions_pharmacien_success(self, client, app):
        """Un pharmacien peut également analyser les interactions."""
        with app.app_context():
            User.query.filter_by(email='pharmacien@hopital.cm').delete()
            db.session.commit()
            user = User(nom='Pharm', prenom='Paul', email='pharmacien@hopital.cm', role=Role.PHARMACIEN)
            user.set_password('Password123!')
            db.session.add(user)
            db.session.commit()

        # Login as pharmacien
        response = client.post('/api/v1/auth/login', json={
            'email': 'pharmacien@hopital.cm', 'password': 'Password123!'
        })
        token = response.get_json()['access_token']
        headers = {'Authorization': f'Bearer {token}'}

        response = client.post('/api/v1/ia/interactions', json={
            'drugs': ['ibuprofen', 'warfarin']
        }, headers=headers)

        assert response.status_code == 200
        assert response.get_json()['interactions_found'] == 1

        # Cleanup
        with app.app_context():
            db.session.delete(User.query.filter_by(email='pharmacien@hopital.cm').first())
            db.session.commit()

    def test_check_interactions_patient_forbidden(self, client, patient_headers):
        """Un patient ne peut pas accéder à l'outil d'analyse d'interactions."""
        response = client.post('/api/v1/ia/interactions', json={
            'drugs': ['aspirin', 'warfarin']
        }, headers=patient_headers)
        assert response.status_code == 403

    def test_check_patient_alerts_success(self, client, test_carte, test_user, medecin_headers, app):
        """Un médecin peut voir les alertes actives pour un patient (allergies et interactions de prescriptions)."""
        with app.app_context():
            dossier = Dossier.query.filter_by(patient_id=test_carte.patient_id).first()
            if not dossier:
                dossier = Dossier(patient_id=test_carte.patient_id)
                db.session.add(dossier)
                db.session.flush()

            # Set patient allergies to "aspirin"
            dossier.allergies = encrypt_data("aspirin, penicillin")
            
            # Create active prescription with "aspirin" and "warfarin" (interaction + allergy)
            consult = Consultation(
                dossier_id=dossier.id,
                medecin_id=test_user.id,
                symptoms=encrypt_data("fever"),
                diagnosis=encrypt_data("malaria"),
                notes=encrypt_data("none")
            )
            db.session.add(consult)
            db.session.flush()

            presc = Prescription(consultation_id=consult.id, status='active')
            db.session.add(presc)
            db.session.flush()

            item1 = PrescriptionItem(prescription_id=presc.id, drug_name='aspirin', dosage='500mg', duration='5d')
            item2 = PrescriptionItem(prescription_id=presc.id, drug_name='warfarin', dosage='2mg', duration='5d')
            db.session.add_all([item1, item2])
            db.session.commit()

        response = client.get(f'/api/v1/ia/alertes/{test_carte.patient_id}', headers=medecin_headers)
        assert response.status_code == 200
        data = response.get_json()
        assert data['alerts_count'] >= 2  # 1 Allergy Alert + 1 Drug Interaction
        
        # Verify types
        types = [alert['type'] for alert in data['alerts']]
        assert "Allergy Alert" in types
        assert "Drug Interaction" in types

        # Cleanup
        with app.app_context():
            db.session.delete(item1)
            db.session.delete(item2)
            db.session.delete(presc)
            db.session.delete(consult)
            db.session.commit()

    def test_check_patient_alerts_forbidden_patient(self, client, test_carte, patient_headers):
        """Un patient ne peut pas interroger directement ses alertes de cette manière."""
        response = client.get(f'/api/v1/ia/alertes/{test_carte.patient_id}', headers=patient_headers)
        assert response.status_code == 403

    def test_clinical_guidance_success(self, client, medecin_headers):
        """Un médecin peut soumettre des symptômes pour obtenir des suggestions de diagnostic."""
        response = client.post('/api/v1/ia/aide-diagnostic', json={
            'symptoms': 'Le patient présente une forte fièvre et une toux sèche.'
        }, headers=medecin_headers)

        assert response.status_code == 200
        data = response.get_json()
        assert len(data['suggested_diagnoses']) >= 1
        assert data['suggested_diagnoses'][0]['disease'] == "Infection respiratoire aiguë / Grippe"

    def test_check_constants_trends_success(self, client, test_carte, test_user, medecin_headers, app):
        """Un médecin peut analyser la tendance des constantes vitales."""
        with app.app_context():
            # Add two vital signs records showing rising temperature (fever) and hypertension
            v1 = ConstantesVitales(
                patient_id=test_carte.patient_id,
                temperature=37.0,
                tension_arterielle="120/80",
                date_mesure=datetime.utcnow() - timedelta(hours=5),
                enregistre_par=test_user.id
            )
            v2 = ConstantesVitales(
                patient_id=test_carte.patient_id,
                temperature=38.8,  # Rising & fever
                tension_arterielle="145/95", # Hypertension
                date_mesure=datetime.utcnow(),
                enregistre_par=test_user.id
            )
            db.session.add_all([v1, v2])
            db.session.commit()

        response = client.get(f'/api/v1/ia/constantes/{test_carte.patient_id}', headers=medecin_headers)
        assert response.status_code == 200
        data = response.get_json()
        assert data['has_alerts'] is True
        
        # Verify alert details
        indicators = [alert['indicator'] for alert in data['alerts']]
        assert "Température" in indicators
        assert "Tension artérielle" in indicators
        
        assert "Température en hausse" in data['trends'][0]

        # Cleanup
        with app.app_context():
            db.session.delete(v1)
            db.session.delete(v2)
            db.session.commit()
