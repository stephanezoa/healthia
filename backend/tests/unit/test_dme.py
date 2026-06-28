# tests/unit/test_dme.py
import pytest
from app.blueprints.auth.models import Role


class TestDmeService:

    def test_get_dossier_succes_medecin(self, client, test_carte, medecin_headers):
        """Un médecin peut consulter le dossier complet d'un patient."""
        response = client.get(f'/api/v1/dme/{test_carte.patient_id}', headers=medecin_headers)
        assert response.status_code == 200
        data = response.get_json()
        assert data['patient_id'] == test_carte.patient_id
        assert 'consultations' in data
        assert 'examens' in data
        assert 'vaccins' in data
        assert 'constantes' in data

    def test_get_dossier_succes_patient_self(self, client, test_carte, patient_headers):
        """Un patient peut consulter son propre dossier."""
        response = client.get(f'/api/v1/dme/{test_carte.patient_id}', headers=patient_headers)
        assert response.status_code == 200

    def test_get_dossier_forbidden_patient_other(self, client, test_carte, patient_headers):
        """Un patient ne peut pas consulter le dossier d'un autre patient."""
        # Querying an ID that is not their own (e.g., patient_id + 99)
        response = client.get(f'/api/v1/dme/{test_carte.patient_id + 99}', headers=patient_headers)
        assert response.status_code == 403

    def test_update_patient_profil_succes(self, client, test_carte, medecin_headers):
        """Un médecin peut mettre à jour le profil d'un patient."""
        response = client.put(f'/api/v1/dme/{test_carte.patient_id}/profil', json={
            'nom': 'NouveauNom',
            'telephone': '+237699999999'
        }, headers=medecin_headers)
        assert response.status_code == 200
        assert response.get_json()['patient']['nom'] == 'NouveauNom'

    def test_ajouter_consultation_succes(self, client, test_carte, medecin_headers):
        """Un médecin peut enregistrer une consultation."""
        response = client.post(f'/api/v1/dme/{test_carte.patient_id}/consultation', json={
            'symptoms': 'Fièvre intense et maux de tête',
            'diagnosis': 'Suspicion de Paludisme',
            'notes': 'Recommander repos et traitement immédiat'
        }, headers=medecin_headers)
        assert response.status_code == 201
        assert 'consultation' in response.get_json()

    def test_get_consultations_history(self, client, test_carte, medecin_headers):
        """Un médecin peut consulter l'historique des consultations."""
        # Add consultation first
        client.post(f'/api/v1/dme/{test_carte.patient_id}/consultation', json={
            'symptoms': 'Mal de gorge',
            'diagnosis': 'Angine',
            'notes': 'Test de diagnostic rapide'
        }, headers=medecin_headers)
        
        response = client.get(f'/api/v1/dme/{test_carte.patient_id}/consultations', headers=medecin_headers)
        assert response.status_code == 200
        history = response.get_json()
        assert len(history) > 0

    def test_ajouter_prescription_succes(self, client, test_carte, medecin_headers):
        """Un médecin peut créer une ordonnance liée à sa dernière consultation."""
        # 1. Add consultation
        client.post(f'/api/v1/dme/{test_carte.patient_id}/consultation', json={
            'symptoms': 'Toux sèche',
            'diagnosis': 'Bronchite',
            'notes': ''
        }, headers=medecin_headers)
        
        # 2. Add prescription
        response = client.post(f'/api/v1/dme/{test_carte.patient_id}/prescription', json={
            'items': [
                {'drug_name': 'Amoxicilline', 'dosage': '500mg 3x par jour', 'duration': '7 jours'},
                {'drug_name': 'Paracétamol', 'dosage': '1g 3x par jour', 'duration': '3 jours'}
            ]
        }, headers=medecin_headers)
        assert response.status_code == 201
        assert 'prescription' in response.get_json()

    def test_ajouter_examen_succes_medecin(self, client, test_carte, medecin_headers):
        """Un médecin peut ajouter un résultat d'examen."""
        response = client.post(f'/api/v1/dme/{test_carte.patient_id}/examen', json={
            'type_examen': 'Goutte Épaisse (GE)',
            'resultats': 'Positif (+)'
        }, headers=medecin_headers)
        assert response.status_code == 201
        assert 'examen' in response.get_json()

    def test_ajouter_examen_succes_infirmier(self, client, test_carte, infirmier_headers):
        """Un infirmier peut également ajouter un résultat d'examen."""
        response = client.post(f'/api/v1/dme/{test_carte.patient_id}/examen', json={
            'type_examen': 'NFS Hémogramme',
            'resultats': 'Globules blancs dans les normes'
        }, headers=infirmier_headers)
        assert response.status_code == 201

    def test_get_vaccins_succes(self, client, test_carte, patient_headers):
        """Tout le monde connecté peut voir le carnet de vaccination."""
        response = client.get(f'/api/v1/dme/{test_carte.patient_id}/vaccins', headers=patient_headers)
        assert response.status_code == 200
        assert isinstance(response.get_json(), list)

    def test_ajouter_constantes_succes_infirmier(self, client, test_carte, infirmier_headers):
        """Un infirmier peut enregistrer les constantes vitales d'un patient."""
        response = client.post(f'/api/v1/dme/{test_carte.patient_id}/constantes', json={
            'tension_arterielle': '120/80',
            'temperature': 37.2,
            'pouls': 72,
            'poids': 70.5,
            'taille': 175.0,
            'sp_o2': 98
        }, headers=infirmier_headers)
        assert response.status_code == 201
        assert response.get_json()['constantes']['tension_arterielle'] == '120/80'
