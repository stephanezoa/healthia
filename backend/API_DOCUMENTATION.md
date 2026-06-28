# Documentation de l'API - Médecine Web App

Ce document décrit l'ensemble des points de terminaison (endpoints) disponibles dans l'API du backend de Médecine Web App (version 1.0.0).

---

## Sommaire
1. [Authentification (Auth)](#1-authentification-auth)
2. [Cartes Médicales (Carte)](#2-cartes-médicales-carte)
3. [Dossier Médical Électronique (DME)](#3-dossier-médical-électronique-dme)
4. [Rendez-vous (RDV)](#4-rendez-vous-rdv)
5. [Intelligence Artificielle (IA)](#5-intelligence-artificielle-ia)
6. [Pharmacie](#6-pharmacie)
7. [Paiement](#7-paiement)
8. [Administration](#8-administration)

---

## 1. Authentification (Auth)
Toutes les routes (sauf mention contraire) nécessitent un Header `Authorization: Bearer <token>`.

* **`POST /api/v1/auth/login`**
  * **Description :** Connexion classique.
  * **Payload :** `{"email": "...", "password": "..."}`
* **`POST /api/v1/auth/nfc`**
  * **Description :** Connexion par carte NFC.
  * **Payload :** `{"uid_nfc": "04:AB:CD:EF:12"}`
* **`POST /api/v1/auth/qr`**
  * **Description :** Connexion via un QR Code de secours.
  * **Payload :** `{"qr_token": "..."}`
* **`POST /api/v1/auth/refresh`**
  * **Description :** Renouvellement du token. Nécessite un `Refresh Token`.
* **`POST /api/v1/auth/logout`**
  * **Description :** Révocation du token (déconnexion).
* **`PUT /api/v1/auth/password`**
  * **Description :** Changement de mot de passe.
  * **Payload :** `{"ancien_password": "...", "nouveau_password": "...", "confirmation": "..."}`
* **`GET /api/v1/auth/me`**
  * **Description :** Récupérer les informations de l'utilisateur connecté.

---

## 2. Cartes Médicales (Carte)

* **`POST /api/v1/carte/create`**
  * **Description :** Crée une carte pour un patient (Admin uniquement).
  * **Payload :** `{"patient_id": 1, "uid_nfc": "...", "duree_validite_ans": 3}`
* **`GET /api/v1/carte/scan/<uid_nfc>`**
  * **Description :** Lit la carte NFC et retourne le résumé du patient.
* **`PUT /api/v1/carte/update/<carte_id>`**
  * **Description :** Met à jour une carte (statut, expiration).
* **`GET /api/v1/carte/qr/<patient_id>`**
  * **Description :** Génère un QR code de secours pour le patient en base64.
* **`DELETE /api/v1/carte/revoke/<carte_id>`**
  * **Description :** Révoque une carte médicale.
  * **Payload :** `{"motif": "Perte ou vol"}`

---

## 3. Dossier Médical Électronique (DME)

* **`GET /api/v1/dme/<patient_id>`**
  * **Description :** Lire le dossier médical complet.
* **`PUT /api/v1/dme/<patient_id>/profil`**
  * **Description :** Mettre à jour le profil santé d'un patient.
* **`POST /api/v1/dme/<patient_id>/consultation`**
  * **Description :** Ajouter une consultation médicale.
* **`GET /api/v1/dme/<patient_id>/consultations`**
  * **Description :** Historique des consultations.
* **`POST /api/v1/dme/<patient_id>/prescription`**
  * **Description :** Ajouter une ordonnance.
* **`POST /api/v1/dme/<patient_id>/examen`**
  * **Description :** Ajouter un résultat d'examen.
* **`GET /api/v1/dme/<patient_id>/vaccins`**
  * **Description :** Voir le carnet de vaccination.
* **`POST /api/v1/dme/<patient_id>/constantes`**
  * **Description :** Enregistrer les constantes vitales.

---

## 4. Rendez-vous (RDV)

* **`POST /api/v1/rdv/create`**
  * **Description :** Planifier un rendez-vous.
  * **Payload :** `{"patient_id": 1, "medecin_id": 2, "appointment_date": "YYYY-MM-DDTHH:MM", "reason": "..."}`
* **`GET /api/v1/rdv/patient/<patient_id>`**
  * **Description :** Voir les RDV d'un patient.
* **`GET /api/v1/rdv/medecin/<medecin_id>`**
  * **Description :** Voir l'agenda d'un médecin.
* **`PUT /api/v1/rdv/<rdv_id>/annuler`**
  * **Description :** Annuler un RDV.
* **`PUT /api/v1/rdv/<rdv_id>/confirmer`**
  * **Description :** Confirmer un RDV (par le médecin).

---

## 5. Intelligence Artificielle (IA)

* **`POST /api/v1/ia/interactions`**
  * **Description :** Vérifier les interactions médicamenteuses.
  * **Payload :** `{"drugs": ["Paracétamol", "Ibuprofène"]}`
* **`GET /api/v1/ia/alertes/<patient_id>`**
  * **Description :** Récupérer les alertes actives pour un patient.
* **`POST /api/v1/ia/aide-diagnostic`**
  * **Description :** Suggestions de diagnostic selon les symptômes.
  * **Payload :** `{"symptoms": "Maux de tête, fièvre"}`
* **`GET /api/v1/ia/constantes/<patient_id>`**
  * **Description :** Analyse des tendances des constantes vitales.

---

## 6. Pharmacie

* **`GET /api/v1/pharmacie/stock`**
  * **Description :** Consulter l'inventaire.
* **`POST /api/v1/pharmacie/stock`**
  * **Description :** Ajouter/Mettre à jour le stock.
  * **Payload :** `{"medicament_id": 1, "quantity": 50, "threshold": 10, "batch_number": "...", "expiry_date": "YYYY-MM-DD"}`
* **`GET /api/v1/pharmacie/valider/<prescription_id>`**
  * **Description :** Valider le statut actif d'une ordonnance.
* **`POST /api/v1/pharmacie/dispenser`**
  * **Description :** Délivrer les médicaments d'une ordonnance.
  * **Payload :** `{"prescription_id": 1}`

---

## 7. Paiement

* **`POST /api/v1/paiement/initier`**
  * **Description :** Initier un paiement Mobile Money.
  * **Payload :** `{"phone": "690000000", "amount": 5000, "provider": "OM", "description": "Consultation"}`
* **`POST /api/v1/paiement/callback`**
  * **Description :** Webhook pour le prestataire de paiement.
* **`GET /api/v1/paiement/facture/<facture_id>`**
  * **Description :** Télécharger une facture au format PDF.
* **`GET /api/v1/paiement/historique/<patient_id>`**
  * **Description :** Obtenir l'historique de paiements d'un patient.

---

## 8. Administration

* **`POST /api/v1/admin/etablissements`**
  * **Description :** Enregistrer un établissement de santé ou une pharmacie.
  * **Payload :** `{"name": "...", "type": "...", "address": "...", "phone": "...", "email": "..."}`
* **`GET /api/v1/admin/etablissements`**
  * **Description :** Lister les établissements.
* **`POST /api/v1/admin/users`**
  * **Description :** Lier un profil médical à un utilisateur.
  * **Payload :** `{"user_id": 1, "etablissement_id": 2, "specialty": "Généraliste", "license_number": "..."}`
* **`GET /api/v1/admin/users`**
  * **Description :** Lister le personnel de santé.
