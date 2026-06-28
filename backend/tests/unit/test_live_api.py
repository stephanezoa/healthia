import os
import sys
import time
import socket
import subprocess
import requests
import pytest

# Ensure imports can find the app
sys.path.insert(0, '/Users/tech/Médecine/backend')

# Use a specific database file for integration testing
INTEGRATION_DB_PATH = "/Users/tech/Médecine/backend/app/test_integration.db"
INTEGRATION_DATABASE_URL = f"sqlite:///{INTEGRATION_DB_PATH}"
os.environ["DATABASE_URL"] = INTEGRATION_DATABASE_URL
SERVER_LOG_PATH = "/Users/tech/Médecine/backend/app/test_live_server.log"

from app import create_app, db
from app.blueprints.auth.models import User, Role
from app.blueprints.carte.models import CarteMedicale
from app.blueprints.dme.models import Patient, Dossier
from app.blueprints.pharmacie.models import Medicament, Stock
from app.blueprints.admin.models import Etablissement, Personnel
from app.utils.crypto import encrypt_data

def get_free_port():
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.bind(('', 0))
    port = s.getsockname()[1]
    s.close()
    return port

@pytest.fixture(scope='class', autouse=True)
def live_server_instance():
    # 1. Seed DB before starting server
    os.environ["DATABASE_URL"] = INTEGRATION_DATABASE_URL
    app = create_app('dev')
    app.config['SQLALCHEMY_DATABASE_URI'] = INTEGRATION_DATABASE_URL
    with app.app_context():
        from sqlalchemy import inspect
        print(f"\nPARENT DB URL: {db.engine.url}", flush=True)
        db.create_all()
        tables = inspect(db.engine).get_table_names()
        print(f"PARENT TABLES CREATED: {tables}", flush=True)
        if os.path.exists(INTEGRATION_DB_PATH):
            print(f"PARENT DB FILE SIZE: {os.path.getsize(INTEGRATION_DB_PATH)} bytes", flush=True)
        else:
            print("PARENT DB FILE DOES NOT EXIST ON DISK!", flush=True)
        # Clean existing test users and records
        db.session.query(CarteMedicale).delete()
        db.session.query(Personnel).delete()
        db.session.query(User).delete()
        db.session.query(Dossier).delete()
        db.session.query(Patient).delete()
        db.session.query(Etablissement).delete()
        db.session.query(Medicament).delete()
        db.session.query(Stock).delete()
        db.session.commit()

        # Etablissement
        hosp = Etablissement(id=1, name="Hopital de reference", type="hopital")
        db.session.add(hosp)
        db.session.flush()

        # Users
        admin_user = User(id=1, nom="Admin", prenom="System", email="admin@test.cm", role=Role.ADMIN, etablissement_id=1)
        admin_user.set_password("Password123!")

        medecin_user = User(id=2, nom="Dr. Dupont", prenom="Jean", email="medecin@test.cm", role=Role.MEDECIN, etablissement_id=1, specialite="Cardiologue")
        medecin_user.set_password("Password123!")

        patient_user = User(id=3, nom="Alice", prenom="Martin", email="patient@test.cm", role=Role.PATIENT)
        patient_user.set_password("Password123!")

        sec_user = User(id=4, nom="Secretaire", prenom="Sophie", email="secretaire@test.cm", role=Role.SECRETAIRE, etablissement_id=1)
        sec_user.set_password("Password123!")

        db.session.add_all([admin_user, medecin_user, patient_user, sec_user])
        db.session.flush()

        # Patient Info & Dossier
        patient = Patient(id=3, nom="Alice", prenom="Martin", email="patient@test.cm", telephone="+237699999999")
        db.session.add(patient)
        db.session.flush()

        # Set default sensitive fields (encrypted)
        dossier = Dossier(
            patient_id=3,
            blood_type="O+",
            allergies=encrypt_data("Aucune"),
            medical_history=encrypt_data("Asthme léger")
        )
        db.session.add(dossier)

        # NFC card for patient
        carte = CarteMedicale(
            patient_id=3,
            uid_nfc="04:AB:CD:EF:12:34:56",
            qr_code_token="secourstoken_alice",
            statut="ACTIVE",
            emis_par=1
        )
        db.session.add(carte)

        # Medicament & Stock
        med1 = Medicament(id=1, name="Paracetamol", compound="Acetaminophen", price=250.0)
        med2 = Medicament(id=2, name="Ibuprofene", compound="Ibuprofen", price=500.0)
        db.session.add_all([med1, med2])
        db.session.flush()

        stock1 = Stock(medicament_id=1, quantity=50, threshold=10)
        stock2 = Stock(medicament_id=2, quantity=5, threshold=10) # Trigger low stock alert
        db.session.add_all([stock1, stock2])

        db.session.commit()
        db.session.remove()
        db.engine.dispose()

    # 2. Boot live Flask server using absolute path
    port = get_free_port()
    env = os.environ.copy()
    env["PYTHONPATH"] = "backend/app:backend"
    env["FLASK_APP"] = "run.py"
    env["DATABASE_URL"] = INTEGRATION_DATABASE_URL
    
    flask_bin = "/Users/tech/Médecine/venv/bin/flask"
    
    with open(SERVER_LOG_PATH, "w") as log_file:
        server_process = subprocess.Popen(
            [flask_bin, "run", f"--port={port}"],
            cwd="/Users/tech/Médecine/backend",
            env=env,
            stdout=log_file,
            stderr=log_file
        )
    
    # Wait for server to boot
    time.sleep(3.5)
    base_url = f"http://127.0.0.1:{port}"
    
    yield base_url
    
    # Teardown: terminate server & clean DB file
    server_process.terminate()
    server_process.wait()
    
    if os.path.exists(INTEGRATION_DB_PATH):
        try:
            os.remove(INTEGRATION_DB_PATH)
        except OSError:
            pass

class TestLiveAPI:

    @pytest.fixture(autouse=True)
    def setup_tokens(self, live_server_instance):
        self.base_url = live_server_instance
        
        # Authenticate and retrieve access tokens for all roles
        r_admin = requests.post(f"{self.base_url}/api/v1/auth/login", json={'email': 'admin@test.cm', 'password': 'Password123!'})
        assert r_admin.status_code == 200, f"Login admin failed: {r_admin.text}"
        self.admin_token = r_admin.json().get('access_token')
        
        r_med = requests.post(f"{self.base_url}/api/v1/auth/login", json={'email': 'medecin@test.cm', 'password': 'Password123!'})
        assert r_med.status_code == 200, f"Login doctor failed: {r_med.text}"
        self.med_token = r_med.json().get('access_token')
        
        r_pat = requests.post(f"{self.base_url}/api/v1/auth/login", json={'email': 'patient@test.cm', 'password': 'Password123!'})
        assert r_pat.status_code == 200, f"Login patient failed: {r_pat.text}"
        self.pat_token = r_pat.json().get('access_token')

        r_sec = requests.post(f"{self.base_url}/api/v1/auth/login", json={'email': 'secretaire@test.cm', 'password': 'Password123!'})
        assert r_sec.status_code == 200, f"Login secretary failed: {r_sec.text}"
        self.sec_token = r_sec.json().get('access_token')

        self.adm_headers = {'Authorization': f'Bearer {self.admin_token}'} if self.admin_token else {}
        self.med_headers = {'Authorization': f'Bearer {self.med_token}'} if self.med_token else {}
        self.pat_headers = {'Authorization': f'Bearer {self.pat_token}'} if self.pat_token else {}
        self.sec_headers = {'Authorization': f'Bearer {self.sec_token}'} if self.sec_token else {}

    def test_auth_login_methods(self):
        """Test classic email login, NFC scan login, and backup QR token login."""
        # 1. NFC scan login
        r_nfc = requests.post(f"{self.base_url}/api/v1/auth/nfc", json={'uid_nfc': '04:AB:CD:EF:12:34:56'})
        assert r_nfc.status_code == 200
        assert 'access_token' in r_nfc.json()

        # 2. QR code login
        r_qr = requests.post(f"{self.base_url}/api/v1/auth/qr", json={'qr_token': 'secourstoken_alice'})
        assert r_qr.status_code == 200
        assert 'access_token' in r_qr.json()

        # 3. Get currently authenticated profile details
        r_me = requests.get(f"{self.base_url}/api/v1/auth/me", headers=self.pat_headers)
        assert r_me.status_code == 200
        assert r_me.json()['user']['email'] == 'patient@test.cm'

    def test_carte_operations(self):
        """Test scanning card and generating backup QR code."""
        # 1. Scan NFC card (Requires doctor role)
        r_scan = requests.get(f"{self.base_url}/api/v1/carte/scan/04:AB:CD:EF:12:34:56", headers=self.med_headers)
        assert r_scan.status_code == 200
        assert r_scan.json()['carte']['statut'] == 'ACTIVE'

        # 2. Generate backup QR code (Requires patient role)
        r_qr = requests.get(f"{self.base_url}/api/v1/carte/qr/3", headers=self.pat_headers)
        assert r_qr.status_code == 200
        assert 'qr_code_base64' in r_qr.json()

    def test_dme_crud_operations(self):
        """Test retrieving, adding constants, consultation, and prescriptions inside DME."""
        # 1. Fetch patient dossier (Requires patient/doctor role)
        r_dme = requests.get(f"{self.base_url}/api/v1/dme/3", headers=self.pat_headers)
        assert r_dme.status_code == 200
        assert r_dme.json()['blood_type'] == 'O+'
        assert r_dme.json()['allergies'] == 'Aucune'

        # 2. Add vital constants (Requires doctor/infirmier role)
        r_const = requests.post(f"{self.base_url}/api/v1/dme/3/constantes", headers=self.med_headers, json={
            'tension_arterielle': '120/80',
            'temperature': 37.2,
            'pouls': 72,
            'poids': 70.5,
            'taille': 175.0,
            'sp_o2': 98
        })
        assert r_const.status_code == 201

        # 3. Add clinical consultation record (Requires doctor role)
        r_consult = requests.post(f"{self.base_url}/api/v1/dme/3/consultation", headers=self.med_headers, json={
            'symptoms': 'Toux sèche, fatigue',
            'diagnosis': 'Bronchite légère',
            'notes': 'Repos recommandé pendant 3 jours'
        })
        assert r_consult.status_code == 201
        consult_id = r_consult.json()['consultation']['id']

        # 4. Add medical prescription linked to the consultation (Requires doctor role)
        r_presc = requests.post(f"{self.base_url}/api/v1/dme/3/prescription", headers=self.med_headers, json={
            'items': [
                {'drug_name': 'Paracetamol', 'dosage': '1g 3x/jour', 'duration': '3 jours'},
                {'drug_name': 'Amoxicilline', 'dosage': '500mg 2x/jour', 'duration': '5 jours'}
            ]
        })
        assert r_presc.status_code == 201

    def test_rendezvous_scheduler(self):
        """Test scheduling appointments and validating booking conflict overlaps."""
        # 1. Create a successful appointment (Requires patient role)
        r_rdv = requests.post(f"{self.base_url}/api/v1/rdv/create", headers=self.pat_headers, json={
            'patient_id': 3,
            'medecin_id': 2,
            'appointment_date': '2026-08-01T14:00:00',
            'reason': 'Consultation cardiologue'
        })
        assert r_rdv.status_code == 201
        rdv_id = r_rdv.json()['appointment']['id']

        # 2. Check overlap conflict: scheduling another appointment with same doctor within 30 min threshold
        r_conflict = requests.post(f"{self.base_url}/api/v1/rdv/create", headers=self.pat_headers, json={
            'patient_id': 3,
            'medecin_id': 2,
            'appointment_date': '2026-08-01T14:15:00',
            'reason': 'Consultation bis'
        })
        assert r_conflict.status_code == 400
        assert 'chevauchement' in r_conflict.json()['error']

        # 3. Retrieve patient appointments
        r_pat_rdvs = requests.get(f"{self.base_url}/api/v1/rdv/patient/3", headers=self.pat_headers)
        assert r_pat_rdvs.status_code == 200
        assert len(r_pat_rdvs.json()) >= 1

        # 4. Cancel appointment
        r_cancel = requests.put(f"{self.base_url}/api/v1/rdv/{rdv_id}/annuler", headers=self.pat_headers)
        assert r_cancel.status_code == 200

    def test_ia_medical_analysis(self):
        """Test drug-drug interaction checker, diagnostic guidelines helper, and vital signs alerts."""
        # 1. Drug-drug interactions checker (Requires doctor/pharmacist role)
        r_inter = requests.post(f"{self.base_url}/api/v1/ia/interactions", headers=self.med_headers, json={
            'drugs': ['Aspirin', 'Warfarin']
        })
        assert r_inter.status_code == 200
        assert r_inter.json()['interactions_found'] > 0

        # 2. Diagnostic guidance symptom helper (Requires doctor role)
        r_diag = requests.post(f"{self.base_url}/api/v1/ia/aide-diagnostic", headers=self.med_headers, json={
            'symptoms': 'Fievre elevee, maux de tete, frissons'
        })
        assert r_diag.status_code == 200
        assert any(d['disease'] == 'Paludisme / Malaria' for d in r_diag.json()['suggested_diagnoses'])

        # 3. Active constant alerts
        r_alerts = requests.get(f"{self.base_url}/api/v1/ia/alertes/3", headers=self.med_headers)
        assert r_alerts.status_code == 200

    def test_payment_mobile_money_flow(self):
        """Test initiating payment, receiving operator webhook callback, and downloading invoice receipt."""
        # 1. Initiate MoMo payment (Requires patient role)
        r_pay = requests.post(f"{self.base_url}/api/v1/paiement/initier", headers=self.pat_headers, json={
            'phone': '+237699999999',
            'amount': 7500.0,
            'provider': 'orange',
            'description': 'Consultation cardiologue'
        })
        assert r_pay.status_code == 200
        txn_ref = r_pay.json().get('transaction_ref')
        facture_id = r_pay.json().get('facture_id')

        # 2. Operator webhook callback (Public access)
        r_callback = requests.post(f"{self.base_url}/api/v1/paiement/callback", json={
            'reference': txn_ref,
            'status': 'SUCCESSFUL'
        })
        assert r_callback.status_code == 200
        assert r_callback.json()['statut'] == 'PAID'

        # 3. Download PDF invoice receipt (Requires patient/admin role)
        r_pdf = requests.get(f"{self.base_url}/api/v1/paiement/facture/{facture_id}", headers=self.pat_headers)
        assert r_pdf.status_code == 200
        assert r_pdf.headers['Content-Type'] == 'application/pdf'
        assert len(r_pdf.content) > 0

    def test_pharmacy_and_inventory(self):
        """Test viewing/updating stock and dispensing medicines."""
        # 1. View inventory (Requires pharmacist/doctor/admin role)
        r_inv = requests.get(f"{self.base_url}/pharmacie/stock", headers=self.adm_headers)
        assert r_inv.status_code == 200

        # 2. Update stock count
        r_stock = requests.post(f"{self.base_url}/pharmacie/stock", headers=self.adm_headers, json={
            'medicament_id': 1,
            'quantity': 100
        })
        assert r_stock.status_code == 200

        # 3. Create a prescription to dispense
        r_presc = requests.post(f"{self.base_url}/api/v1/dme/3/prescription", headers=self.med_headers, json={
            'items': [{'drug_name': 'Paracetamol', 'dosage': '1g', 'duration': '1 jour'}]
        })
        presc_id = r_presc.json()['prescription']['id']

        # 4. Dispense prescription (Requires pharmacist/admin role)
        r_disp = requests.post(f"{self.base_url}/pharmacie/dispenser", headers=self.adm_headers, json={
            'prescription_id': presc_id
        })
        assert r_disp.status_code == 200
        assert r_disp.json()['status'] == 'success'

    def test_admin_medical_facilities(self):
        """Test querying health establishments and listing medical personnel."""
        # 1. Get health facilities (Requires admin role)
        r_hosp = requests.get(f"{self.base_url}/admin/etablissements", headers=self.adm_headers)
        assert r_hosp.status_code == 200
        assert len(r_hosp.json()) == 1
        assert r_hosp.json()[0]['name'] == 'Hopital de reference'

        # 2. Get personnel profiles
        r_staff = requests.get(f"{self.base_url}/admin/users", headers=self.adm_headers)
        assert r_staff.status_code == 200
