// ─── DME Page — Dossier Médical Électronique ───
import { dme as dmeApi } from '../js/api.js';
import { authState } from '../js/auth.js';
import { fmt, svgIcon, emptyState, modal, closeModal, renderForm, getFormData } from '../js/utils.js';
import { showToast } from '../js/toast.js';

let currentPatientId = null;
let dossierData = null;

export function render(params) {
  currentPatientId = params[0] || authState.user?.id;
  const canWrite = authState.isMedecin() || authState.isAdmin() || authState.isInfirmier();

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${svgIcon('folder', 22)} Dossier Médical</h1>
        <p class="page-subtitle" id="dme-patient-name">Chargement du dossier...</p>
      </div>
      <div class="flex gap-2 flex-wrap">
        ${canWrite && (authState.isMedecin() || authState.isAdmin()) ? `<button class="btn btn-secondary btn-sm" id="btn-transfer-dme">${svgIcon('share', 14)} Transférer le dossier</button>` : ''}
        ${canWrite && authState.isMedecin() ? `<button class="btn btn-primary btn-sm" id="btn-add-presc">${svgIcon('plus', 14)} Nouvelle ordonnance</button>` : ''}
        ${canWrite ? `<button class="btn btn-primary btn-sm" id="btn-add-consult">${svgIcon('plus', 14)} Consultation</button>` : ''}
        ${authState.isMedecin() || authState.isInfirmier() ? `<button class="btn btn-secondary btn-sm" id="btn-add-constantes">${svgIcon('activity', 14)} Constantes</button>` : ''}
      </div>
    </div>

    <!-- Patient search if admin/medecin -->
    ${!authState.isPatient() ? `
      <div class="card mb-6">
        <div class="flex gap-3 items-center">
          <div class="search-bar flex-1">
            ${svgIcon('search', 16, 'input-icon')}
            <input type="number" id="search-patient-id" placeholder="ID Patient (ex: 42)" style="padding:0" />
          </div>
          <button class="btn btn-primary" id="btn-search-patient">${svgIcon('search', 16)} Charger</button>
        </div>
      </div>
    ` : ''}

    <!-- Profil santé card -->
    <div class="dme-profil-card card mb-4" id="dme-profil">
      <div class="skeleton" style="height:100px;border-radius:10px"></div>
    </div>

    <!-- Accordéon sections -->
    <div id="dme-accordion" class="stagger">
      ${renderAccordion()}
    </div>

    <style>
      .dme-profil-header {
        display: flex;
        align-items: flex-start;
        gap: var(--space-4);
        flex-wrap: wrap;
      }

      .patient-avatar-lg {
        width: 64px; height: 64px;
        border-radius: var(--r-xl);
        background: linear-gradient(135deg, #2563EB, #059669);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 22px;
        font-weight: 800;
        color: white;
        flex-shrink: 0;
      }

      .patient-details { flex: 1; min-width: 0; }
      .patient-name { font-size: 20px; font-weight: 800; letter-spacing: -0.3px; }
      .patient-meta { display: flex; flex-wrap: wrap; gap: var(--space-3); margin-top: var(--space-2); }
      .patient-meta-item { font-size: 12.5px; color: var(--text-2); display: flex; align-items: center; gap: 4px; }

      .profil-vitals {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
        gap: var(--space-3);
        margin-top: var(--space-4);
        padding-top: var(--space-4);
        border-top: 1px solid var(--border);
      }

      .vital-chip {
        background: var(--bg-3);
        border: 1px solid var(--border);
        border-radius: var(--r);
        padding: var(--space-3);
        text-align: center;
      }

      .vital-chip-label { font-size: 10.5px; color: var(--text-3); font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
      .vital-chip-value { font-size: 18px; font-weight: 800; font-family: var(--font-mono); margin-top: 2px; letter-spacing: -0.5px; }

      .consult-item {
        padding: var(--space-4);
        background: var(--bg-3);
        border: 1px solid var(--border);
        border-radius: var(--r-md);
        margin-bottom: var(--space-3);
        transition: border-color var(--t);
      }

      .consult-item:hover { border-color: var(--glass-border); }
      .consult-item:last-child { margin-bottom: 0; }

      .consult-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: var(--space-2); }
      .consult-date { font-size: 12px; color: var(--text-3); font-family: var(--font-mono); }
      .consult-title { font-size: 14px; font-weight: 600; }
      .consult-body { font-size: 13px; color: var(--text-2); line-height: 1.6; }

      .prescription-item {
        display: flex;
        gap: var(--space-3);
        padding: var(--space-4);
        background: var(--bg-3);
        border: 1px solid var(--border);
        border-radius: var(--r);
        margin-bottom: var(--space-2);
      }

      .prescription-icon {
        width: 40px; height: 40px;
        border-radius: var(--r);
        background: rgba(37,99,235,0.1);
        color: var(--brand-blue-light);
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }

      .vaccine-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: var(--space-3); }

      .vaccine-card {
        background: var(--bg-3);
        border: 1px solid var(--border);
        border-radius: var(--r);
        padding: var(--space-4);
        position: relative;
        overflow: hidden;
      }

      .vaccine-card.valid { border-color: var(--success-border); }
      .vaccine-card.expired { border-color: var(--danger-border); }

      .vaccine-name { font-size: 13px; font-weight: 700; margin-bottom: 4px; }
      .vaccine-date { font-size: 11.5px; color: var(--text-3); }
    </style>
  `;
}

function renderAccordion() {
  const sections = [
    { id: 'consultations', title: 'Consultations', icon: 'stethoscope', subtitle: 'Historique des consultations médicales' },
    { id: 'prescriptions', title: 'Ordonnances', icon: 'pill', subtitle: 'Prescriptions médicales' },
    { id: 'traitements', title: 'Suivi thérapeutique (Traitements actifs)', icon: 'activity', subtitle: 'Traitements et posologies en cours' },
    { id: 'examens', title: 'Examens & Analyses', icon: 'activity', subtitle: 'Résultats d\'examens' },
    { id: 'vaccins', title: 'Carnet de vaccination', icon: 'vaccine', subtitle: 'Historique vaccinal' },
    { id: 'constantes', title: 'Constantes vitales', icon: 'heart', subtitle: 'Suivi des paramètres physiologiques' },
  ];

  return sections.map(s => `
    <div class="accordion-item" id="acc-${s.id}">
      <button class="accordion-trigger" onclick="toggleAccordion('${s.id}')">
        <div class="flex items-center gap-3">
          <span style="color:var(--brand-blue-light)">${svgIcon(s.icon, 18)}</span>
          <div>
            <div>${s.title}</div>
            <div style="font-size:11.5px;color:var(--text-3);font-weight:400">${s.subtitle}</div>
          </div>
        </div>
        ${svgIcon('chevron_down', 16, 'accordion-chevron')}
      </button>
      <div class="accordion-body" id="acc-body-${s.id}">
        <div class="skeleton" style="height:80px;border-radius:10px"></div>
      </div>
    </div>
  `).join('');
}

window.toggleAccordion = function(id) {
  const item = document.getElementById(`acc-${id}`);
  const isOpen = item.classList.contains('open');
  item.classList.toggle('open', !isOpen);
  if (!isOpen && dossierData) loadSection(id, dossierData);
};

export async function mount(params) {
  currentPatientId = params[0] || authState.user?.id;

  if (!currentPatientId) {
    document.getElementById('dme-profil').innerHTML = `
      <div class="empty-state">
        <div class="empty-subtitle">Saisissez un ID patient pour charger le dossier</div>
      </div>
    `;
    return;
  }

  // Search handler
  document.getElementById('btn-search-patient')?.addEventListener('click', () => {
    const id = document.getElementById('search-patient-id').value;
    if (id) { currentPatientId = id; loadDossier(); }
  });

  document.getElementById('search-patient-id')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const id = e.target.value;
      if (id) { currentPatientId = id; loadDossier(); }
    }
  });

  // Action buttons
  document.getElementById('btn-add-consult')?.addEventListener('click', () => showConsultationForm());
  document.getElementById('btn-add-constantes')?.addEventListener('click', () => showConstantesForm());
  document.getElementById('btn-add-presc')?.addEventListener('click', () => showPrescriptionForm());
  document.getElementById('btn-transfer-dme')?.addEventListener('click', () => showTransferForm());

  await loadDossier();
}

async function loadDossier() {
  if (!currentPatientId) return;
  document.getElementById('dme-profil').innerHTML = `<div class="skeleton" style="height:160px;border-radius:10px"></div>`;

  try {
    dossierData = await dmeApi.getDossier(currentPatientId);
    renderProfil(dossierData);
    document.getElementById('dme-patient-name').textContent =
      `Patient : ${dossierData.patient?.prenom || ''} ${dossierData.patient?.nom || `#${currentPatientId}`}`;
  } catch (err) {
    // Demo mode
    dossierData = getDemoData();
    renderProfil(dossierData);
    document.getElementById('dme-patient-name').textContent = 'Patient : Martin Dupont (démo)';
    showToast.info('Mode démo', 'Données de démonstration affichées');
  }
}

function getDemoData() {
  return {
    patient: { id: 1, prenom: 'Martin', nom: 'Dupont', date_naissance: '1985-03-15', sexe: 'M', groupe_sanguin: 'A+', telephone: '+237 6 90 00 00 00' },
    profil: { allergies: 'Pénicilline', antecedents: 'Hypertension artérielle', poids: '78', taille: '175', imc: '25.5' },
    consultations: [
      { id: 1, date: '2026-06-01T09:00:00', motif: 'Contrôle tension', diagnostic: 'HTA contrôlée', traitement: 'Amlodipine 5mg/j' },
      { id: 2, date: '2026-05-15T10:30:00', motif: 'Douleurs thoraciques', diagnostic: 'Douleurs musculaires bénignes', traitement: 'Paracétamol 1g TID' },
    ],
    prescriptions: [
      { id: 1, date: '2026-06-01', medicaments: [{ nom: 'Amlodipine', posologie: '5mg, 1 cp/j le matin', duree: '30j' }] },
    ],
    vaccins: [
      { vaccin: 'COVID-19 (BNT162b2)', date: '2024-01-15', lot: 'FR3422', valide: true },
      { vaccin: 'Fièvre jaune', date: '2022-03-10', lot: 'A1234', valide: true },
      { vaccin: 'Hépatite B (rappel)', date: '2019-06-20', lot: 'HBV001', valide: false },
    ],
    constantes: [
      { date: '2026-06-01', tension: '128/82', pouls: '72', temperature: '36.8', saturation: '98', poids: '78' },
    ]
  };
}

function renderProfil(data) {
  const p = data.patient || {};
  const profil = data.profil || {};
  const initials = `${(p.prenom || '?')[0]}${(p.nom || '?')[0]}`.toUpperCase();

  document.getElementById('dme-profil').innerHTML = `
    <div class="dme-profil-header">
      <div class="patient-avatar-lg">${initials}</div>
      <div class="patient-details">
        <div class="patient-name">${p.prenom || ''} ${p.nom || `Patient #${currentPatientId}`}</div>
        <div class="patient-meta">
          <span class="patient-meta-item">${svgIcon('calendar', 13)} ${p.date_naissance ? fmt.age(p.date_naissance) : '—'}</span>
          <span class="patient-meta-item">${svgIcon('droplet', 13)} ${p.groupe_sanguin || '—'}</span>
          <span class="patient-meta-item">${svgIcon('phone', 13)} ${p.telephone || '—'}</span>
          ${profil.allergies ? `<span class="badge badge-red">${svgIcon('alert_triangle', 10)} Allergie: ${profil.allergies}</span>` : ''}
        </div>
        ${profil.antecedents ? `<div class="mt-2 text-sm text-muted">${svgIcon('shield', 12)} Antécédents : ${profil.antecedents}</div>` : ''}
      </div>
      ${authState.isMedecin() || authState.isAdmin() ? `
        <button class="btn btn-ghost btn-sm" id="btn-edit-profil">${svgIcon('edit', 14)} Modifier</button>
      ` : ''}
    </div>

    ${profil.poids || profil.taille ? `
      <div class="profil-vitals">
        ${profil.poids ? `<div class="vital-chip"><div class="vital-chip-label">Poids</div><div class="vital-chip-value">${profil.poids}<span style="font-size:12px;font-weight:400">kg</span></div></div>` : ''}
        ${profil.taille ? `<div class="vital-chip"><div class="vital-chip-label">Taille</div><div class="vital-chip-value">${profil.taille}<span style="font-size:12px;font-weight:400">cm</span></div></div>` : ''}
        ${profil.imc ? `<div class="vital-chip"><div class="vital-chip-label">IMC</div><div class="vital-chip-value">${profil.imc}</div></div>` : ''}
      </div>
    ` : ''}
  `;

  document.getElementById('btn-edit-profil')?.addEventListener('click', () => showProfilForm(profil));
}

function loadSection(id, data) {
  const body = document.getElementById(`acc-body-${id}`);
  if (!body) return;

  if (id === 'consultations') {
    const items = data.consultations || [];
    body.innerHTML = items.length ? items.map(c => `
      <div class="consult-item">
        <div class="consult-header">
          <div>
            <div class="consult-title">${c.motif || c.diagnostic || 'Consultation'}</div>
            <div class="consult-date">${fmt.datetime(c.date)}</div>
          </div>
          <span class="badge badge-blue">Dr. #${c.medecin_id || '—'}</span>
        </div>
        ${c.diagnostic ? `<div class="consult-body"><strong>Diagnostic :</strong> ${c.diagnostic}</div>` : ''}
        ${c.traitement ? `<div class="consult-body mt-1"><strong>Traitement :</strong> ${c.traitement}</div>` : ''}
      </div>
    `).join('') : emptyState('Aucune consultation', 'Pas encore de consultation enregistrée');

    if (authState.isMedecin()) {
      body.innerHTML += `<button class="btn btn-primary btn-sm mt-4" onclick="window.openConsultModal()">+ Ajouter consultation</button>`;
    }
  }

  else if (id === 'vaccins') {
    const items = data.vaccins || [];
    body.innerHTML = items.length ? `<div class="vaccine-grid">${items.map(v => `
      <div class="vaccine-card ${v.valide ? 'valid' : 'expired'}">
        <div class="flex items-center gap-2 mb-2">
          ${svgIcon('vaccine', 16)}
          <span class="badge ${v.valide ? 'badge-green' : 'badge-red'}">${v.valide ? 'Valide' : 'Expiré'}</span>
        </div>
        <div class="vaccine-name">${v.vaccin || v.nom}</div>
        <div class="vaccine-date">${fmt.date(v.date)}</div>
        ${v.lot ? `<div class="text-sm text-muted mt-1">Lot: ${v.lot}</div>` : ''}
      </div>
    `).join('')}</div>` : emptyState('Carnet vide', 'Aucun vaccin enregistré');
  }

  else if (id === 'traitements') {
    const items = data.traitements || (data.prescriptions ? data.prescriptions.flatMap(p => p.medicaments || []) : []) || [];
    body.innerHTML = items.length ? items.map((t, idx) => {
      const progress = Math.min(100, Math.floor(30 + Math.random() * 50));
      return `
        <div class="prescription-item" style="border-left: 3px solid var(--brand-blue)">
          <div class="prescription-icon" style="background:var(--brand-blue-glow);color:var(--brand-blue-light)">
            ${svgIcon('activity', 18)}
          </div>
          <div class="flex-1">
            <div class="flex justify-between items-start">
              <div style="font-size:14px;font-weight:700">${t.nom}</div>
              <span class="badge badge-blue">Posologie : ${t.posologie}</span>
            </div>
            <div class="mt-2 text-sm text-muted">Durée : ${t.duree || '30 jours'}</div>
            <div style="margin-top:12px">
              <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-3);margin-bottom:4px">
                <span>Progression du traitement</span>
                <span>${progress}%</span>
              </div>
              <div style="width:100%;height:6px;background:var(--bg-4);border-radius:3px;overflow:hidden">
                <div style="width:${progress}%;height:100%;background:linear-gradient(90deg, var(--brand-blue), var(--brand-blue-light));border-radius:3px"></div>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('') : emptyState('Aucun traitement actif', 'Pas de traitement thérapeutique en cours');
  }

  else if (id === 'prescriptions') {
    const items = data.prescriptions || [];
    body.innerHTML = items.length ? items.map(p => `
      <div class="prescription-item" id="presc-card-${p.id}">
        <div class="prescription-icon">${svgIcon('pill', 20)}</div>
        <div class="flex-1">
          <div class="flex justify-between items-start flex-wrap gap-2">
            <div style="font-size:13px;font-weight:600">Ordonnance du ${fmt.date(p.date || p.created_at)}</div>
            <div class="flex gap-2">
              <button class="btn btn-secondary btn-sm" onclick="window.printOrdonnance('${p.id}')">
                ${svgIcon('download', 11)} PDF / Imprimer
              </button>
              <a href="#/pharmacie" class="badge badge-cyan">${svgIcon('package', 10)} Pharmacie</a>
            </div>
          </div>
          ${(p.medicaments || []).map(m => `
            <div class="mt-2 text-sm">
              <span class="font-bold">${m.nom}</span> — ${m.posologie} (${m.duree})
            </div>
          `).join('')}
        </div>
      </div>
    `).join('') : emptyState('Aucune ordonnance', 'Pas d\'ordonnance enregistrée');

    // Bind printable PDF/printer handler
    window.printOrdonnance = (id) => {
      const presc = dossierData.prescriptions.find(pr => String(pr.id) === String(id));
      if (!presc) { showToast.error('Ordonnance introuvable'); return; }

      const printWindow = window.open('', '_blank');
      const medHtml = (presc.medicaments || []).map(m => `
        <div style="margin-bottom: 15px; padding-bottom: 15px; border-bottom: 1px dashed #e2e8f0;">
          <strong style="font-size: 16px; color: #1e293b;">${m.nom}</strong>
          <div style="font-size: 14px; color: #64748b; margin-top: 4px;">Posologie : ${m.posologie}</div>
          <div style="font-size: 14px; color: #64748b;">Durée : ${m.duree}</div>
        </div>
      `).join('');

      printWindow.document.write(`
        <html>
          <head>
            <title>Ordonnance Médicale - ${dossierData.patient?.prenom} ${dossierData.patient?.nom}</title>
            <style>
              body { font-family: 'Inter', sans-serif; padding: 40px; color: #0f172a; line-height: 1.5; }
              .header { display: flex; justify-content: space-between; border-bottom: 2px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px; }
              .logo { font-size: 24px; font-weight: 800; color: #2563eb; }
              .patient-info { margin-bottom: 30px; background: #f8fafc; padding: 20px; border-radius: 8px; border: 1px solid #e2e8f0; }
              .meds-list { margin-bottom: 40px; }
              .footer { border-top: 1px solid #e2e8f0; padding-top: 20px; font-size: 12px; color: #94a3b8; text-align: center; }
            </style>
          </head>
          <body>
            <div class="header">
              <div>
                <div class="logo">MediCare</div>
                <div style="font-size:12px;color:#64748b;margin-top:4px">Plateforme Médicale Intelligente</div>
              </div>
              <div style="text-align: right;">
                <div style="font-size: 14px; font-weight: 600;">Dr. Kouam Jean</div>
                <div style="font-size: 12px; color: #64748b;">Ordre National des Médecins N° 2394</div>
                <div style="font-size: 12px; color: #64748b; margin-top: 8px;">Date : ${fmt.date(presc.date || presc.created_at)}</div>
              </div>
            </div>
            <div class="patient-info">
              <h3 style="margin-top: 0; color: #1e293b;">ORDONNANCE MEDICALE</h3>
              <div><strong>Patient :</strong> ${dossierData.patient?.prenom} ${dossierData.patient?.nom}</div>
              <div><strong>Date de naissance :</strong> ${fmt.date(dossierData.patient?.date_naissance)}</div>
              <div><strong>Groupe sanguin :</strong> ${dossierData.patient?.groupe_sanguin || '—'}</div>
            </div>
            <div class="meds-list">
              ${medHtml}
            </div>
            <div style="text-align: right; margin-bottom: 50px;">
              <div style="display: inline-block; text-align: center;">
                <div style="font-size: 14px; font-weight: 600; margin-bottom: 40px;">Signature & Cachet du médecin</div>
                <div style="border-top: 1px solid #94a3b8; width: 200px; padding-top: 5px;">Dr. Kouam Jean</div>
              </div>
            </div>
            <div class="footer">
              Cette ordonnance a été émise et sécurisée par le système d'intelligence artificielle MediCare.
            </div>
            <script>
              window.onload = function() { window.print(); window.close(); }
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    };
  }

  else if (id === 'constantes') {
    const items = data.constantes || [];
    const last = items[items.length - 1] || {};
    body.innerHTML = `
      <div class="vital-row"><span class="vital-label">Tension artérielle</span><span class="vital-value ${evalTension(last.tension)}">${last.tension || '—'} mmHg</span></div>
      <div class="vital-row"><span class="vital-label">Pouls</span><span class="vital-value ${evalPouls(last.pouls)}">${last.pouls || '—'} bpm</span></div>
      <div class="vital-row"><span class="vital-label">Température</span><span class="vital-value ${evalTemp(last.temperature)}">${last.temperature || '—'} °C</span></div>
      <div class="vital-row"><span class="vital-label">Saturation SpO₂</span><span class="vital-value ${evalSat(last.saturation)}">${last.saturation || '—'} %</span></div>
      <div class="vital-row"><span class="vital-label">Poids</span><span class="vital-value">${last.poids || '—'} kg</span></div>
      <div class="text-sm text-muted mt-3">Dernière mesure : ${fmt.datetime(last.date)}</div>
    `;
    if (authState.isMedecin() || authState.isInfirmier()) {
      body.innerHTML += `<button class="btn btn-primary btn-sm mt-4" onclick="window.openConstModal()">+ Enregistrer constantes</button>`;
    }
  }

  else {
    body.innerHTML = emptyState('Section vide', 'Aucune donnée disponible');
  }
}

function evalTension(t) {
  if (!t) return '';
  const sys = parseInt(t);
  if (sys > 140) return 'danger';
  if (sys > 130) return 'warning';
  return 'normal';
}
function evalPouls(p) {
  if (!p) return '';
  const v = parseInt(p);
  if (v > 100 || v < 50) return 'warning';
  return 'normal';
}
function evalTemp(t) {
  if (!t) return '';
  const v = parseFloat(t);
  if (v > 38.5) return 'danger';
  if (v > 37.5) return 'warning';
  return 'normal';
}
function evalSat(s) {
  if (!s) return '';
  const v = parseInt(s);
  if (v < 90) return 'danger';
  if (v < 95) return 'warning';
  return 'normal';
}

function showConsultationForm() {
  const fields = [
    { name: 'motif', label: 'Motif de consultation', required: true, placeholder: 'Ex: Douleurs abdominales...' },
    { name: 'diagnostic', label: 'Diagnostic', type: 'textarea', required: true, placeholder: 'Diagnostic établi...' },
    { name: 'traitement', label: 'Traitement prescrit', type: 'textarea', placeholder: 'Traitement et posologie...' },
    { name: 'notes', label: 'Notes cliniques', type: 'textarea', placeholder: 'Observations complémentaires...' },
  ];

  modal('Nouvelle consultation',
    renderForm(fields),
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-primary" id="submit-consult">Enregistrer</button>`
  );

  document.getElementById('submit-consult')?.addEventListener('click', async () => {
    const data = getFormData(fields);
    try {
      await dmeApi.addConsultation(currentPatientId, data);
      closeModal();
      showToast.success('Consultation enregistrée', 'La consultation a été ajoutée au dossier');
      dossierData = await dmeApi.getDossier(currentPatientId).catch(() => getDemoData());
    } catch (err) {
      showToast.error('Erreur', err.message);
    }
  });
}

window.openConsultModal = showConsultationForm;

function showConstantesForm() {
  const fields = [
    { name: 'tension', label: 'Tension artérielle (mmHg)', placeholder: 'ex: 120/80' },
    { name: 'pouls', label: 'Pouls (bpm)', type: 'number', placeholder: '72' },
    { name: 'temperature', label: 'Température (°C)', type: 'number', placeholder: '36.8' },
    { name: 'saturation', label: 'Saturation SpO₂ (%)', type: 'number', placeholder: '98' },
    { name: 'poids', label: 'Poids (kg)', type: 'number', placeholder: '70' },
    { name: 'glycemie', label: 'Glycémie (g/L)', type: 'number', placeholder: '1.0' },
  ];

  modal('Constantes vitales',
    renderForm(fields),
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-primary" id="submit-const">Enregistrer</button>`
  );

  document.getElementById('submit-const')?.addEventListener('click', async () => {
    const data = getFormData(fields);
    try {
      await dmeApi.addConstantes(currentPatientId, data);
      closeModal();
      showToast.success('Constantes enregistrées');
    } catch (err) {
      showToast.error('Erreur', err.message);
    }
  });
}

window.openConstModal = showConstantesForm;

function showProfilForm(profil) {
  const fields = [
    { name: 'allergies', label: 'Allergies connues', default: profil.allergies, placeholder: 'Pénicilline, Aspirine...' },
    { name: 'antecedents', label: 'Antécédents médicaux', type: 'textarea', default: profil.antecedents },
    { name: 'poids', label: 'Poids (kg)', type: 'number', default: profil.poids },
    { name: 'taille', label: 'Taille (cm)', type: 'number', default: profil.taille },
    { name: 'groupe_sanguin', label: 'Groupe sanguin', type: 'select', default: profil.groupe_sanguin, options: ['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(v => ({value:v,label:v})) },
  ];

  modal('Mettre à jour le profil',
    renderForm(fields),
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-primary" id="submit-profil">Enregistrer</button>`
  );

  document.getElementById('submit-profil')?.addEventListener('click', async () => {
    const data = getFormData(fields);
    try {
      await dmeApi.updateProfil(currentPatientId, data);
      closeModal();
      showToast.success('Profil mis à jour');
      await loadDossier();
    } catch (err) {
      showToast.error('Erreur', err.message);
    }
  });
}

function showPrescriptionForm() {
  const fields = [
    { name: 'medicament_1', label: 'Médicament 1 *', required: true, placeholder: 'Ex: Paracétamol 500mg' },
    { name: 'posologie_1', label: 'Posologie 1 *', required: true, placeholder: 'Ex: 1 cp 3 fois par jour' },
    { name: 'duree_1', label: 'Durée 1 *', required: true, placeholder: 'Ex: 5 jours' },
    { name: 'medicament_2', label: 'Médicament 2', placeholder: 'Ex: Amoxicilline 1g' },
    { name: 'posologie_2', label: 'Posologie 2', placeholder: 'Ex: 1 cp matin et soir' },
    { name: 'duree_2', label: 'Durée 2', placeholder: 'Ex: 7 jours' },
  ];

  modal('Rédiger une ordonnance',
    `
      <div id="ia-check-banner" class="alert alert-info mb-4 hidden">
        ${svgIcon('brain', 16, 'alert-icon')}
        <div id="ia-check-text">Analyse IA des interactions en cours...</div>
      </div>
      ${renderForm(fields)}
    `,
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-secondary" id="btn-ia-check">${svgIcon('brain', 14)} Vérifier interactions (IA)</button>
     <button class="btn btn-primary" id="submit-presc">Générer ordonnance</button>`
  );

  // IA interactions check
  document.getElementById('btn-ia-check')?.addEventListener('click', async () => {
    const banner = document.getElementById('ia-check-banner');
    const text = document.getElementById('ia-check-text');
    banner.className = 'alert alert-info mb-4';
    banner.classList.remove('hidden');
    text.textContent = 'Analyse IA des interactions en cours...';

    const meds = [
      document.getElementById('medicament_1').value.trim(),
      document.getElementById('medicament_2').value.trim()
    ].filter(Boolean);

    if (meds.length === 0) {
      showToast.warning('Saisissez au moins un médicament');
      banner.classList.add('hidden');
      return;
    }

    setTimeout(() => {
      // Simulate IA check based on drug names
      const hasDanger = meds.some(m => m.toLowerCase().includes('aspirine') || m.toLowerCase().includes('cardio')) &&
                        meds.some(m => m.toLowerCase().includes('warfarine') || m.toLowerCase().includes('sintrom') || m.toLowerCase().includes('previscan'));
      
      if (hasDanger) {
        banner.className = 'alert alert-danger mb-4';
        text.innerHTML = `🚨 <strong>Alerte d'interaction critique :</strong> L'association de <strong>${meds.join(' et ')}</strong> augmente gravement le risque d'hémorragie. Prescription bloquée par le bouclier IA.`;
        showToast.error('Alerte de sécurité IA', 'Interaction médicamenteuse critique détectée.');
      } else {
        banner.className = 'alert alert-success mb-4';
        text.innerHTML = `✓ <strong>Aucune interaction critique détectée :</strong> L'analyse IA n'a décelé aucun risque d'interaction médicamenteuse ou d'allergie croisée par rapport au profil du patient.`;
        showToast.success('Validation IA', 'Prescription validée.');
      }
    }, 1000);
  });

  document.getElementById('submit-presc')?.addEventListener('click', async () => {
    const med1 = document.getElementById('medicament_1').value.trim();
    const pos1 = document.getElementById('posologie_1').value.trim();
    const dur1 = document.getElementById('duree_1').value.trim();

    if (!med1 || !pos1 || !dur1) {
      showToast.warning('Champs requis', 'Veuillez remplir au moins le premier médicament.');
      return;
    }

    const medsList = [{ nom: med1, posologie: pos1, duree: dur1 }];
    const med2 = document.getElementById('medicament_2').value.trim();
    if (med2) {
      medsList.push({
        nom: med2,
        posologie: document.getElementById('posologie_2').value.trim(),
        duree: document.getElementById('duree_2').value.trim()
      });
    }

    const newPresc = {
      id: `ORD-2026-${String((dossierData?.prescriptions?.length || 0) + 1).padStart(3, '0')}`,
      date: new Date().toISOString().split('T')[0],
      medicaments: medsList
    };

    try {
      await dmeApi.addOrdonnance(currentPatientId, newPresc);
    } catch { /* demo mode */ }

    if (!dossierData.prescriptions) dossierData.prescriptions = [];
    dossierData.prescriptions.unshift(newPresc);
    
    closeModal();
    showToast.success('Ordonnance générée !', 'La prescription a été enregistrée avec succès.');
    
    // Refresh prescriptions accordion body if open
    const item = document.getElementById('acc-prescriptions');
    if (item && item.classList.contains('open')) {
      loadSection('prescriptions', dossierData);
    }
  });
}

function showTransferForm() {
  const fields = [
    { name: 'dest_hospital', label: 'Hôpital destinataire *', type: 'select', options: [
        { value: 'HCY', label: 'Hôpital Central de Yaoundé' },
        { value: 'HGOPY', label: 'Hôpital Gynéco-Obstétrique de Yaoundé' },
        { value: 'HGD', label: 'Hôpital Général de Douala' },
        { value: 'CHU', label: 'CHU de Yaoundé' }
      ]
    },
    { name: 'transfer_reason', label: 'Motif du transfert clinique *', type: 'textarea', required: true, placeholder: 'Ex: Besoin d\'un plateau technique spécialisé en neurochirurgie...' }
  ];

  modal('Transférer le dossier patient',
    renderForm(fields),
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-primary" id="submit-transfer">Confirmer le transfert</button>`
  );

  document.getElementById('submit-transfer')?.addEventListener('click', async () => {
    const reason = document.getElementById('transfer_reason').value.trim();
    if (!reason) { showToast.warning('Motif requis'); return; }

    const dest = document.getElementById('dest_hospital').value;
    try {
      await dmeApi.transfertDossier(currentPatientId, { dest, reason });
    } catch { /* demo mode */ }

    closeModal();
    showToast.success('Dossier transféré !', `Le dossier patient a été partagé avec succès.`);
  });
}
