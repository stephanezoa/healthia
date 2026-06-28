# tests/unit/test_paiement.py
import pytest
from app.blueprints.auth.models import Role, User
from app.blueprints.paiement.models import Facture
from app.extensions import db

@pytest.fixture(autouse=True)
def clean_factures(app):
    yield
    with app.app_context():
        Facture.query.delete()
        db.session.commit()

class TestPaiementService:

    def test_initiate_payment_success(self, client, test_carte, patient_headers):
        """Un patient peut initier son propre paiement."""
        response = client.post('/api/v1/paiement/initier', json={
            'phone': '+237699999999',
            'amount': 25000.0,
            'provider': 'mtn',
            'description': 'Consultation spécialisée'
        }, headers=patient_headers)

        assert response.status_code == 200
        data = response.get_json()
        assert data['status'] == 'pending'
        assert data['provider'] == 'mtn'
        assert data['amount'] == 25000.0
        
        # Verify saved in db
        facture = Facture.query.filter_by(reference_paiement=data['transaction_ref']).first()
        assert facture is not None
        assert facture.montant == 25000.0
        assert facture.statut == 'PENDING'

    def test_initiate_payment_invalid_role_forbidden(self, client, medecin_headers):
        """Un médecin ne peut pas initier un paiement mobile money."""
        response = client.post('/api/v1/paiement/initier', json={
            'phone': '+237699999999',
            'amount': 5000.0,
            'provider': 'orange'
        }, headers=medecin_headers)
        assert response.status_code == 403

    def test_payment_callback_success(self, client, test_carte, app):
        """Le webhook opérateur met à jour le statut de la facture."""
        # 1. Create a pending invoice
        with app.app_context():
            facture = Facture(
                patient_id=test_carte.patient_id,
                montant=15000.0,
                statut='PENDING',
                reference_paiement='TXN-MOCKCALLBACK'
            )
            db.session.add(facture)
            db.session.commit()

        # 2. Call callback webhook (public)
        response = client.post('/api/v1/paiement/callback', json={
            'reference': 'TXN-MOCKCALLBACK',
            'status': 'SUCCESSFUL'
        })
        assert response.status_code == 200
        assert response.get_json()['statut'] == 'PAID'

        # Verify db updated
        with app.app_context():
            updated = Facture.query.filter_by(reference_paiement='TXN-MOCKCALLBACK').first()
            assert updated.statut == 'PAID'

    def test_download_invoice_success(self, client, test_carte, patient_headers, app):
        """Un patient peut télécharger sa facture au format PDF."""
        with app.app_context():
            facture = Facture(
                patient_id=test_carte.patient_id,
                montant=12500.0,
                statut='PAID',
                reference_paiement='TXN-PDFDOWNLOAD',
                description='Consultation Pédiatrique'
            )
            db.session.add(facture)
            db.session.commit()
            facture_id = facture.id

        response = client.get(f'/api/v1/paiement/facture/{facture_id}', headers=patient_headers)
        assert response.status_code == 200
        assert response.headers['Content-Type'] == 'application/pdf'
        assert f"filename=facture_{facture_id}.pdf" in response.headers['Content-Disposition']
        assert len(response.data) > 0  # Assert binary data returned

    def test_download_invoice_other_patient_forbidden(self, client, test_carte, patient_headers, app):
        """Un patient ne peut pas télécharger la facture d'un autre patient."""
        with app.app_context():
            # Invoice for another patient ID
            facture = Facture(
                patient_id=test_carte.patient_id + 999,
                montant=5000.0,
                statut='PAID',
                reference_paiement='TXN-PDFDOWNLOADOTHER'
            )
            db.session.add(facture)
            db.session.commit()
            facture_id = facture.id

        response = client.get(f'/api/v1/paiement/facture/{facture_id}', headers=patient_headers)
        assert response.status_code == 403

    def test_download_invoice_admin_success(self, client, test_carte, admin_headers, app):
        """Un administrateur peut télécharger n'importe quelle facture."""
        with app.app_context():
            facture = Facture(
                patient_id=test_carte.patient_id,
                montant=8000.0,
                statut='PAID',
                reference_paiement='TXN-PDFDOWNLOADADMIN'
            )
            db.session.add(facture)
            db.session.commit()
            facture_id = facture.id

        response = client.get(f'/api/v1/paiement/facture/{facture_id}', headers=admin_headers)
        assert response.status_code == 200
        assert response.headers['Content-Type'] == 'application/pdf'

    def test_get_payment_history_success(self, client, test_carte, patient_headers, app):
        """Un patient peut consulter son propre historique de paiements."""
        with app.app_context():
            f1 = Facture(patient_id=test_carte.patient_id, montant=5000.0, reference_paiement='TXN-HIST1')
            f2 = Facture(patient_id=test_carte.patient_id, montant=6000.0, reference_paiement='TXN-HIST2')
            db.session.add_all([f1, f2])
            db.session.commit()

        response = client.get(f'/api/v1/paiement/historique/{test_carte.patient_id}', headers=patient_headers)
        assert response.status_code == 200
        history = response.get_json()
        assert len(history) >= 2
        assert history[0]['montant'] in [5000.0, 6000.0]

    def test_get_payment_history_other_patient_forbidden(self, client, test_carte, patient_headers):
        """Un patient ne peut pas voir l'historique de paiements d'un autre patient."""
        response = client.get(f'/api/v1/paiement/historique/{test_carte.patient_id + 999}', headers=patient_headers)
        assert response.status_code == 403

    def test_get_payment_history_admin_success(self, client, test_carte, admin_headers, app):
        """Un administrateur peut voir l'historique de n'importe quel patient."""
        with app.app_context():
            f1 = Facture(patient_id=test_carte.patient_id, montant=3000.0, reference_paiement='TXN-HIST3')
            db.session.add(f1)
            db.session.commit()

        response = client.get(f'/api/v1/paiement/historique/{test_carte.patient_id}', headers=admin_headers)
        assert response.status_code == 200
        assert len(response.get_json()) >= 1
