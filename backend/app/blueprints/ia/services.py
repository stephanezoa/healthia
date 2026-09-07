# app/blueprints/ia/services.py
from datetime import datetime, timedelta
from app.extensions import db
from app.blueprints.auth.models import User, Role
from app.blueprints.dme.models import Dossier, Consultation, Prescription, PrescriptionItem, ConstantesVitales
from app.utils.crypto import decrypt_data

DRUG_INTERACTIONS = {
    ("aspirin", "warfarin"): "Risque élevé de saignement. Une surveillance étroite de la coagulation est requise.",
    ("ibuprofen", "warfarin"): "Risque accru de saignement gastro-intestinal.",
    ("sildenafil", "nitroglycerin"): "Contre-indiqué. La co-administration peut provoquer une hypotension sévère.",
    ("amiodarone", "digoxin"): "Augmentation des taux de digoxine ; risque de toxicité. Réduire la dose de digoxine.",
    ("spironolactone", "lisinopril"): "Risque d'hyperkaliémie. Surveiller les taux de potassium sérique.",
    ("ketoconazole", "simvastatin"): "Risque accru de myopathie et de rhabdomyolyse."
}

class IaService:

    @staticmethod
    def analyze_drug_interactions(drugs):
        """
        Check for potential interactions between a list of prescribed medications.
        """
        normalized_drugs = [d.strip().lower() for d in drugs]
        detected_interactions = []
        
        # Check pairs
        for i in range(len(normalized_drugs)):
            for j in range(i + 1, len(normalized_drugs)):
                pair = (normalized_drugs[i], normalized_drugs[j])
                reverse_pair = (normalized_drugs[j], normalized_drugs[i])
                
                description = DRUG_INTERACTIONS.get(pair) or DRUG_INTERACTIONS.get(reverse_pair)
                if description:
                    detected_interactions.append({
                        "drugs": [drugs[i], drugs[j]],
                        "severity": "High" if any(k in description for k in ["Contre-indiqué", "Contre-indique", "Contraindicated", "élevé", "eleve", "High"]) else "Moderate",
                        "description": description
                    })
                    
        return {
            "drugs_analyzed": drugs,
            "interactions_found": len(detected_interactions),
            "alerts": detected_interactions
        }

    @staticmethod
    def get_patient_active_alerts(patient_id):
        """
        Consolidate active patient alerts based on active prescriptions and allergies.
        """
        dossier = Dossier.query.filter_by(patient_id=patient_id).first()
        if not dossier:
            return {"error": "Dossier médical introuvable"}

        # Decrypt patient allergies
        allergies_text = decrypt_data(dossier.allergies) if dossier.allergies else ""
        patient_allergies = [a.strip().lower() for a in allergies_text.split(',') if a.strip()]

        # Fetch active prescriptions
        active_prescriptions = Prescription.query.join(Consultation).filter(
            Consultation.dossier_id == dossier.id,
            Prescription.status == 'active'
        ).all()

        active_drugs = []
        for p in active_prescriptions:
            for item in p.items:
                active_drugs.append(item.drug_name)

        alerts = []
        
        # 1. Allergy conflicts
        for drug in active_drugs:
            drug_clean = drug.strip().lower()
            for allergy in patient_allergies:
                if allergy in drug_clean or drug_clean in allergy:
                    alerts.append({
                        "type": "Allergy Alert",
                        "severity": "High",
                        "description": f"Conflit d'allergie : Le patient a une allergie connue à '{allergy}', ce qui est incompatible avec le médicament prescrit '{drug}'."
                    })
                    break

        # 2. Drug-drug interactions
        interaction_analysis = IaService.analyze_drug_interactions(active_drugs)
        for interaction in interaction_analysis.get('alerts', []):
            alerts.append({
                "type": "Drug Interaction",
                "severity": interaction.get('severity', 'Moderate'),
                "description": f"Interaction détectée entre {interaction['drugs'][0]} et {interaction['drugs'][1]} : {interaction['description']}"
            })

        return {
            "patient_id": patient_id,
            "active_drugs": active_drugs,
            "alerts": alerts,
            "alerts_count": len(alerts)
        }

    @staticmethod
    def suggest_diagnoses_from_symptoms(symptoms_text):
        """
        AI guidelines suggesting diagnoses based on symptom keywords.
        """
        text = symptoms_text.lower()
        suggestions = []
        
        if "fever" in text or "fièvre" in text or "fievre" in text:
            if "cough" in text or "toux" in text:
                suggestions.append({
                    "disease": "Infection respiratoire aiguë / Grippe",
                    "confidence": 0.85,
                    "recommendation": "Repos, hydratation, antipyrétiques. Évaluer la fréquence respiratoire et ausculter les poumons."
                })
            if "headache" in text or "céphalée" in text or "cephalee" in text or "tête" in text or "tete" in text:
                suggestions.append({
                    "disease": "Paludisme / Malaria",
                    "confidence": 0.90,
                    "recommendation": "Réaliser immédiatement un Test de Diagnostic Rapide (TDR) ou une goutte épaisse."
                })
                
        if "polyurie" in text or "polydipsie" in text or ("soif" in text and "urine" in text) or "diabète" in text or "diabete" in text:
            suggestions.append({
                "disease": "Suspicion de Diabète Sucré",
                "confidence": 0.75,
                "recommendation": "Prescrire une glycémie à jeun et un dosage de l'HbA1c."
            })
            
        if not suggestions:
            suggestions.append({
                "disease": "Syndrome non spécifié",
                "confidence": 0.30,
                "recommendation": "Les symptômes ne correspondent pas aux profils types. Procéder à un examen clinique complet."
            })
            
        return {
            "symptoms_submitted": symptoms_text,
            "suggested_diagnoses": suggestions
        }

    @staticmethod
    def analyze_constants_trends(patient_id):
        """
        Analyze trends in patient vital constants over time.
        """
        constantes = ConstantesVitales.query.filter_by(patient_id=patient_id).order_by(ConstantesVitales.date_mesure.asc()).all()
        if not constantes:
            return {
                "patient_id": patient_id,
                "status": "No data",
                "message": "Aucune constante vitale enregistrée pour ce patient."
            }

        latest = constantes[-1]
        alerts = []
        trends = []

        # Analyze latest temperature
        if latest.temperature:
            if latest.temperature > 39.0:
                alerts.append({
                    "indicator": "Température",
                    "severity": "High",
                    "message": f"Fièvre élevée détectée ({latest.temperature}°C)"
                })
            elif latest.temperature > 38.0:
                alerts.append({
                    "indicator": "Température",
                    "severity": "Moderate",
                    "message": f"Fièvre modérée détectée ({latest.temperature}°C)"
                })
            elif latest.temperature < 35.0:
                alerts.append({
                    "indicator": "Température",
                    "severity": "High",
                    "message": f"Hypothermie détectée ({latest.temperature}°C)"
                })

            # Check trend
            if len(constantes) >= 2:
                prev = constantes[-2]
                if prev.temperature and (latest.temperature - prev.temperature) > 0.5:
                    trends.append("Température en hausse significative.")
                elif prev.temperature and (prev.temperature - latest.temperature) > 0.5:
                    trends.append("Température en baisse.")

        # Analyze latest SpO2
        if latest.sp_o2:
            if latest.sp_o2 < 95:
                alerts.append({
                    "indicator": "SpO2",
                    "severity": "High",
                    "message": f"Désaturation en oxygène / Hypoxie détectée (SpO2 : {latest.sp_o2}%)"
                })

        # Analyze latest Pouls (heart rate)
        if latest.pouls:
            if latest.pouls > 100:
                alerts.append({
                    "indicator": "Pouls",
                    "severity": "Moderate",
                    "message": f"Tachycardie détectée (Pouls : {latest.pouls} bpm)"
                })
            elif latest.pouls < 60:
                alerts.append({
                    "indicator": "Pouls",
                    "severity": "Moderate",
                    "message": f"Bradycardie détectée (Pouls : {latest.pouls} bpm)"
                })

        # Analyze latest Tension (blood pressure)
        if latest.tension_arterielle:
            try:
                parts = latest.tension_arterielle.split('/')
                if len(parts) == 2:
                    sys = int(parts[0])
                    dia = int(parts[1])
                    if sys > 140 or dia > 90:
                        alerts.append({
                            "indicator": "Tension artérielle",
                            "severity": "High",
                            "message": f"Hypertension suspectée (Tension : {latest.tension_arterielle} mmHg)"
                        })
                    elif sys < 90 or dia < 60:
                        alerts.append({
                            "indicator": "Tension artérielle",
                            "severity": "Moderate",
                            "message": f"Hypotension détectée (Tension : {latest.tension_arterielle} mmHg)"
                        })
            except (ValueError, IndexError):
                pass

        # Final recommendation summary
        if alerts:
            recommendation = "Une surveillance clinique rapprochée est conseillée. Prendre contact avec le patient."
        else:
            recommendation = "Constantes vitales stables et dans les normes."

        return {
            "patient_id": patient_id,
            "latest_measurements": latest.to_dict(),
            "measurements_count": len(constantes),
            "trends": trends,
            "alerts": alerts,
            "has_alerts": len(alerts) > 0,
            "recommendation": recommendation
        }

    @staticmethod
    def resume_dossier(patient_id):
        """
        Generate a medical summary using AI based on the patient's DME.
        """
        import os
        import requests
        
        dossier = Dossier.query.filter_by(patient_id=patient_id).first()
        if not dossier:
            return {"error": "Dossier médical introuvable"}

        patient = User.query.get(patient_id)
        if not patient:
            return {"error": "Patient introuvable"}

        # Collect data for summary
        allergies = decrypt_data(dossier.allergies) if dossier.allergies else "Aucune"
        medical_history = decrypt_data(dossier.medical_history) if dossier.medical_history else "Aucun"
        
        consultations = Consultation.query.filter_by(dossier_id=dossier.id).order_by(Consultation.consultation_date.desc()).limit(3).all()
        constantes = ConstantesVitales.query.filter_by(patient_id=patient_id).order_by(ConstantesVitales.date_mesure.desc()).limit(1).first()

        prompt = f"""
        Génère un résumé médical professionnel, concis et structuré (en markdown) pour le patient suivant :
        Nom : {patient.prenom} {patient.nom}
        Groupe Sanguin: {dossier.blood_type}
        Allergies: {allergies}
        Antécédents: {medical_history}
        
        Dernières constantes:
        """
        
        if constantes:
            prompt += f"- Température: {constantes.temperature}°C, Tension: {constantes.tension_arterielle}, Pouls: {constantes.pouls}, SpO2: {constantes.sp_o2}%\n"
        else:
            prompt += "Non disponibles.\n"
            
        prompt += "\nDernières consultations:\n"
        for c in consultations:
            prompt += f"- {c.consultation_date.strftime('%Y-%m-%d')} : Diagnostic: {c.diagnostic}, Notes: {c.notes_cliniques}\n"

        prompt += "\nObjectif : Fournir une synthèse rapide pour un médecin avant une consultation. N'invente pas d'informations."

        api_key = os.environ.get('GOOGLE_API_KEY')
        if not api_key:
            return {"error": "Clé API IA non configurée"}
            
        try:
            model = os.environ.get('GEMINI_MODEL', 'gemini-2.5-flash')
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
            
            response = requests.post(
                url,
                headers={
                    "Content-Type": "application/json"
                },
                json={
                    "system_instruction": {
                        "parts": {
                            "text": "Tu es un assistant médical IA expert. Tu rédiges des synthèses médicales claires, structurées et professionnelles pour les médecins."
                        }
                    },
                    "contents": [{
                        "parts": [{"text": prompt}]
                    }],
                    "generationConfig": {
                        "temperature": 0.3
                    }
                },
                timeout=30
            )
            response.raise_for_status()
            result = response.json()
            resume = result['candidates'][0]['content']['parts'][0]['text']
            
            return {
                "status": "success",
                "patient_id": patient_id,
                "resume_markdown": resume
            }
        except Exception as e:
            return {"error": f"Erreur lors de la génération du résumé: {str(e)}"}

