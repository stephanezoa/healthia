#!/usr/bin/env python3
"""
init_db.py — Initialisation de la base de données Healthia
Usage : python init_db.py

Crée toutes les tables et insère des comptes de démonstration.
"""
import os
import sys

# Charger .env si python-dotenv est disponible
try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(__file__), '.env'))
except ImportError:
    pass

sys.path.insert(0, os.path.dirname(__file__))

from app import create_app
from app.extensions import db

# ─── Comptes démo ─────────────────────────────────────────────────────────────
DEMO_USERS = [
    {
        'nom': 'Admin',
        'prenom': 'Super',
        'email': 'super@hopital.cm',
        'password': 'Password123!',
        'role': 'super_admin',
        'specialite': None,
        'telephone': '+237699000001',
    },
    {
        'nom': 'Admin',
        'prenom': 'Hopital',
        'email': 'admin@hopital.cm',
        'password': 'Password123!',
        'role': 'admin',
        'specialite': None,
        'telephone': '+237699000002',
    },
    {
        'nom': 'Dupont',
        'prenom': 'Jean',
        'email': 'medecin@hopital.cm',
        'password': 'Password123!',
        'role': 'medecin',
        'specialite': 'Médecine générale',
        'telephone': '+237699000003',
    },
    {
        'nom': 'Martin',
        'prenom': 'Claire',
        'email': 'infirmier@hopital.cm',
        'password': 'Password123!',
        'role': 'infirmier',
        'specialite': None,
        'telephone': '+237699000004',
    },
    {
        'nom': 'Bernard',
        'prenom': 'Paul',
        'email': 'pharmacien@hopital.cm',
        'password': 'Password123!',
        'role': 'pharmacien',
        'specialite': None,
        'telephone': '+237699000005',
    },
    {
        'nom': 'Kamga',
        'prenom': 'Alice',
        'email': 'patient@hopital.cm',
        'password': 'Password123!',
        'role': 'patient',
        'specialite': None,
        'telephone': '+237699000006',
    },
]

DEMO_ETABLISSEMENT = {
    'name': 'Hôpital Central de Yaoundé',
    'type': 'hopital',
    'address': 'Avenue Charles de Gaulle, Yaoundé, Cameroun',
    'phone': '+237222234567',
    'email': 'contact@hopital-central.cm',
}

DEMO_PATIENTS = [
    {'nom': 'Kamga', 'prenom': 'Alice', 'email': 'patient@hopital.cm', 'telephone': '+237699000006'},
    {'nom': 'Mvondo', 'prenom': 'Pierre', 'email': 'pierre.mvondo@gmail.com', 'telephone': '+237677111222'},
    {'nom': 'Biyong', 'prenom': 'Marie', 'email': 'marie.biyong@gmail.com', 'telephone': '+237655333444'},
]

DEMO_MEDICAMENTS = [
    {'name': 'Paracétamol 500mg', 'compound': 'paracétamol', 'price': 150.0, 'description': 'Antalgique/Antipyrétique', 'stock': 500},
    {'name': 'Amoxicilline 250mg', 'compound': 'amoxicilline', 'price': 800.0, 'description': 'Antibiotique', 'stock': 200},
    {'name': 'Ibuprofène 400mg', 'compound': 'ibuprofène', 'price': 350.0, 'description': 'Anti-inflammatoire AINS', 'stock': 300},
    {'name': 'Artésunate 50mg', 'compound': 'artésunate', 'price': 1200.0, 'description': 'Antipaludéen', 'stock': 150},
    {'name': 'Metformine 500mg', 'compound': 'metformine', 'price': 500.0, 'description': 'Antidiabétique oral', 'stock': 250},
    {'name': 'Amlodipine 5mg', 'compound': 'amlodipine', 'price': 600.0, 'description': 'Antihypertenseur', 'stock': 8},  # volontairement bas → alerte
    {'name': 'Oméprazole 20mg', 'compound': 'oméprazole', 'price': 450.0, 'description': 'Inhibiteur pompe à protons', 'stock': 180},
    {'name': 'Salbutamol spray', 'compound': 'salbutamol', 'price': 2500.0, 'description': 'Bronchodilatateur', 'stock': 0},  # rupture
]


def init_db():
    app = create_app('dev')

    with app.app_context():
        print("⏳ Création des tables...")
        db.create_all()
        print("✅ Tables créées.")

        # Import models ici pour éviter les imports circulaires
        from app.blueprints.auth.models import User
        from app.blueprints.admin.models import Etablissement, Personnel
        from app.blueprints.dme.models import Patient, Dossier

        # ── Établissement ──────────────────────────────────────────────────────
        etab = Etablissement.query.filter_by(name=DEMO_ETABLISSEMENT['name']).first()
        if not etab:
            etab = Etablissement(**DEMO_ETABLISSEMENT)
            db.session.add(etab)
            db.session.flush()
            print(f"🏥 Établissement créé : {etab.name}")
        else:
            print(f"ℹ️  Établissement déjà existant : {etab.name}")

        # ── Utilisateurs démo ─────────────────────────────────────────────────
        for u_data in DEMO_USERS:
            existing = User.query.filter_by(email=u_data['email']).first()
            if existing:
                print(f"ℹ️  User déjà existant : {u_data['email']}")
                continue

            user = User(
                nom=u_data['nom'],
                prenom=u_data['prenom'],
                email=u_data['email'],
                role=u_data['role'],
                specialite=u_data.get('specialite'),
                telephone=u_data.get('telephone'),
                etablissement_id=etab.id if u_data['role'] != 'patient' else None,
            )
            user.set_password(u_data['password'])
            db.session.add(user)
            db.session.flush()

            # Créer profil Personnel pour le staff
            if u_data['role'] not in ('patient',):
                personnel = Personnel(
                    user_id=user.id,
                    etablissement_id=etab.id,
                    specialty=u_data.get('specialite'),
                )
                db.session.add(personnel)

            print(f"👤 User créé : {u_data['email']} [{u_data['role']}]")

        db.session.commit()

        # ── Patients démo ─────────────────────────────────────────────────────
        for p_data in DEMO_PATIENTS:
            existing = Patient.query.filter_by(email=p_data['email']).first()
            if existing:
                print(f"ℹ️  Patient déjà existant : {p_data['email']}")
                continue

            patient = Patient(**p_data)
            db.session.add(patient)
            db.session.flush()

            dossier = Dossier(
                patient_id=patient.id,
                blood_type='A+',
            )
            db.session.add(dossier)
            print(f"🧑‍⚕️ Patient créé : {p_data['prenom']} {p_data['nom']}")

        db.session.commit()

        # ── Stock pharmacie ───────────────────────────────────────────────────
        try:
            from app.blueprints.pharmacie.models import Medicament, Stock
            for med_data in DEMO_MEDICAMENTS:
                existing = Medicament.query.filter_by(name=med_data['name']).first()
                if not existing:
                    m = Medicament(
                        name=med_data['name'],
                        compound=med_data.get('compound'),
                        description=med_data.get('description'),
                        price=med_data.get('price', 0.0),
                    )
                    db.session.add(m)
                    db.session.flush()
                    # Créer le stock associé
                    stock = Stock(
                        medicament_id=m.id,
                        quantity=med_data.get('stock', 0),
                        threshold=10,
                    )
                    db.session.add(stock)
                    print(f"💊 Médicament créé : {med_data['name']} (stock={med_data.get('stock', 0)})")
                else:
                    print(f"ℹ️  Médicament déjà existant : {med_data['name']}")
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            print(f"⚠️  Pharmacie seed ignoré : {e}")

        print("\n🎉 Base de données initialisée avec succès !")
        print("\n📋 Comptes démo :")
        print("┌─────────────────────────────┬──────────────────┬──────────────┐")
        print("│ Email                       │ Mot de passe     │ Rôle         │")
        print("├─────────────────────────────┼──────────────────┼──────────────┤")
        for u in DEMO_USERS:
            print(f"│ {u['email']:<27} │ {u['password']:<16} │ {u['role']:<12} │")
        print("└─────────────────────────────┴──────────────────┴──────────────┘")


if __name__ == '__main__':
    init_db()
