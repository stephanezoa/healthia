// ─── Page Mode Urgence — Médecin, Infirmier, Personnel + accès PIN ───
import { carte as carteApi, dme as dmeApi, ia as iaApi } from '../js/api.js';
import { authState } from '../js/auth.js';
import { fmt, svgIcon } from '../js/utils.js';
import { showToast } from '../js/toast.js';

const EMERGENCY_PIN = '1234'; // PIN de démonstration
let pinUnlocked = false;
let currentPatient = null;

export function render() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title" style="color:var(--danger)">${svgIcon('alert_triangle', 22)} Mode Urgence Absolue</h1>
        <p class="page-subtitle">Accès immédiat aux données critiques de survie</p>
      </div>
      <div class="flex gap-3">
        <div class="badge" style="background:rgba(220,38,38,0.15);color:#FCA5A5;font-size:12px;padding:6px 12px;border:1px solid rgba(220,38,38,0.3)">
          <span class="status-dot" style="background:var(--danger);animation:pulse 1s infinite"></span>
          MODE URGENCE ACTIF
        </div>
      </div>
    </div>

    <!-- PIN Lock Screen -->
    <div id="urgence-lock" class="${pinUnlocked ? 'hidden' : ''}">
      <div class="urgence-lock-card">
        <div class="urgence-lock-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h2 style="font-size:20px;font-weight:800;margin-bottom:8px">Accès sécurisé</h2>
        <p style="font-size:13px;color:var(--text-3);margin-bottom:var(--space-6)">
          Entrez le PIN d'urgence pour accéder aux données critiques des patients
        </p>

        <!-- PIN display -->
        <div class="pin-display" id="pin-display">
          <div class="pin-dot" id="pin-dot-1"></div>
          <div class="pin-dot" id="pin-dot-2"></div>
          <div class="pin-dot" id="pin-dot-3"></div>
          <div class="pin-dot" id="pin-dot-4"></div>
        </div>

        <!-- Numpad -->
        <div class="pin-numpad">
          ${[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(k => `
            <button class="pin-key ${k === '' ? 'pin-key-empty' : ''}" ${k === '' ? 'disabled' : ''} data-key="${k}">
              ${k}
            </button>
          `).join('')}
        </div>

        <p style="font-size:11.5px;color:var(--text-4);margin-top:var(--space-4)">
          🔒 PIN de démonstration : <strong style="color:var(--text-2)">1234</strong>
        </p>
      </div>
    </div>

    <!-- Emergency Dashboard (after PIN unlock) -->
    <div id="urgence-dashboard" class="${pinUnlocked ? '' : 'hidden'}">

      <!-- Search patient bar -->
      <div class="card mb-5 urgence-search-card">
        <div class="urgence-search-title">
          ${svgIcon('alert_triangle', 18, '', 'color:var(--danger)')} Recherche patient en urgence
        </div>
        <div style="display:flex;gap:var(--space-3);align-items:center">
          <div class="input-group" style="flex:1">
            ${svgIcon('folder', 16, 'input-icon')}
            <input type="text" class="form-control" id="urgence-search"
              placeholder="Nom du patient, ID carte, numéro patient..." />
          </div>
          <button class="btn btn-danger" id="btn-urgence-search" style="white-space:nowrap">
            ${svgIcon('folder', 14)} Accéder au dossier
          </button>
        </div>
        <div style="margin-top:var(--space-3);font-size:12px;color:var(--text-3)">
          Ou scannez la carte médicale NFC/QR du patient
        </div>
        <div class="urgence-demo-btns">
          <button class="btn-chip" onclick="loadDemoPatient('LEMBA')">👤 Patient Lemba</button>
          <button class="btn-chip" onclick="loadDemoPatient('ABENA')">👤 Patient Abena</button>
          <button class="btn-chip" onclick="loadDemoPatient('NJOYA')">👤 Patient Njoya</button>
        </div>
      </div>

      <!-- Patient emergency data (hidden until searched) -->
      <div id="urgence-patient-data" class="hidden">

        <!-- CRITICAL BANNER -->
        <div class="urgence-critical-banner" id="urgence-critical-banner">
          <div style="display:flex;align-items:center;gap:var(--space-3)">
            <div style="font-size:28px">🚨</div>
            <div>
              <div style="font-size:16px;font-weight:800" id="urgent-patient-name">Chargement...</div>
              <div style="font-size:12px;opacity:0.8">Données d'urgence — Accès autorisé</div>
            </div>
          </div>
          <div class="urgence-vital-pills" id="urgence-vital-pills">
            <!-- filled dynamically -->
          </div>
        </div>

        <!-- 2 cols: identity + critical data -->
        <div class="grid-2 mb-5">
          <div class="card urgence-info-card">
            <div class="card-header">
              <div class="card-title" style="color:var(--danger)">${svgIcon('users', 16)} Identité</div>
            </div>
            <div id="urgence-identity">
              ${skeletonRows(5)}
            </div>
          </div>

          <div class="card urgence-info-card" style="border-color:rgba(220,38,38,0.3)">
            <div class="card-header">
              <div class="card-title" style="color:var(--danger)">${svgIcon('heart', 16)} Données vitales critiques</div>
            </div>
            <div id="urgence-vitals">
              ${skeletonRows(5)}
            </div>
          </div>
        </div>

        <!-- Allergies + Ordonnances actives -->
        <div class="grid-2 mb-5">
          <div class="card urgence-info-card" style="border-color:rgba(234,179,8,0.3)">
            <div class="card-header">
              <div class="card-title" style="color:var(--warning)">${svgIcon('alert_triangle', 16)} ⚠ Allergies & Contre-indications</div>
            </div>
            <div id="urgence-allergies">
              <div class="skeleton" style="height:80px;border-radius:var(--r)"></div>
            </div>
          </div>

          <div class="card urgence-info-card">
            <div class="card-header">
              <div class="card-title">${svgIcon('pill', 16)} Traitements en cours</div>
            </div>
            <div id="urgence-traitements">
              <div class="skeleton" style="height:80px;border-radius:var(--r)"></div>
            </div>
          </div>
        </div>

        <!-- IA analysis -->
        <div class="card" style="border-color:rgba(37,99,235,0.3)">
          <div class="card-header">
            <div class="card-title" style="color:var(--brand-blue-light)">${svgIcon('brain', 16)} Analyse IA — Recommandations urgentes</div>
          </div>
          <div id="urgence-ia">
            <div style="display:flex;align-items:center;gap:var(--space-3);color:var(--text-3)">
              <div class="spinner" style="width:16px;height:16px;border-width:2px"></div>
              Analyse IA en cours...
            </div>
          </div>
        </div>

        <!-- Action buttons -->
        <div class="flex gap-3 mt-5 flex-wrap">
          <button class="btn btn-danger" id="btn-urgence-alert">
            ${svgIcon('alert_triangle', 14)} Déclencher alerte équipe
          </button>
          <button class="btn btn-secondary" id="btn-urgence-print" onclick="window.print()">
            ${svgIcon('download', 14)} Imprimer fiche urgence
          </button>
          <button class="btn btn-ghost" id="btn-urgence-reset">
            Nouvelle recherche
          </button>
        </div>

      </div>
    </div>

    <style>
      .urgence-lock-card {
        max-width: 360px;
        margin: 40px auto;
        background: var(--surface);
        border: 1px solid rgba(220,38,38,0.2);
        border-radius: var(--r-lg);
        padding: var(--space-8);
        text-align: center;
        box-shadow: 0 0 40px rgba(220,38,38,0.1);
      }

      .urgence-lock-icon {
        width: 80px; height: 80px;
        border-radius: 50%;
        background: rgba(220,38,38,0.1);
        color: #FCA5A5;
        display: flex; align-items: center; justify-content: center;
        margin: 0 auto var(--space-4);
        border: 2px solid rgba(220,38,38,0.3);
      }

      .pin-display {
        display: flex;
        gap: 16px;
        justify-content: center;
        margin-bottom: var(--space-6);
      }

      .pin-dot {
        width: 18px; height: 18px;
        border-radius: 50%;
        border: 2px solid var(--border);
        background: transparent;
        transition: all 200ms;
      }

      .pin-dot.filled {
        background: var(--brand-blue);
        border-color: var(--brand-blue);
        box-shadow: 0 0 8px rgba(37,99,235,0.4);
      }

      .pin-dot.error {
        background: var(--danger);
        border-color: var(--danger);
        animation: shake 400ms ease;
      }

      @keyframes shake {
        0%, 100% { transform: translateX(0); }
        20% { transform: translateX(-8px); }
        40% { transform: translateX(8px); }
        60% { transform: translateX(-6px); }
        80% { transform: translateX(6px); }
      }

      .pin-numpad {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
        max-width: 240px;
        margin: 0 auto;
      }

      .pin-key {
        height: 56px;
        border-radius: var(--r-md);
        background: var(--surface-2);
        border: 1px solid var(--border);
        font-size: 20px;
        font-weight: 700;
        color: var(--text);
        transition: all 150ms;
        cursor: pointer;
      }

      .pin-key:hover:not(:disabled) { background: var(--surface-3); transform: scale(1.05); }
      .pin-key:active:not(:disabled) { transform: scale(0.95); }
      .pin-key-empty { visibility: hidden; }

      .urgence-search-card {
        background: rgba(220,38,38,0.05);
        border-color: rgba(220,38,38,0.2);
      }

      .urgence-search-title {
        font-size: 14px;
        font-weight: 700;
        color: var(--danger);
        margin-bottom: var(--space-3);
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .urgence-demo-btns {
        display: flex;
        gap: var(--space-2);
        margin-top: var(--space-3);
        flex-wrap: wrap;
      }

      .urgence-critical-banner {
        background: linear-gradient(135deg, rgba(220,38,38,0.15) 0%, rgba(153,27,27,0.1) 100%);
        border: 1px solid rgba(220,38,38,0.3);
        border-radius: var(--r-lg);
        padding: var(--space-5);
        margin-bottom: var(--space-5);
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--space-3);
        color: white;
      }

      .urgence-vital-pills {
        display: flex;
        gap: var(--space-2);
        flex-wrap: wrap;
      }

      .urgence-pill {
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 700;
        border: 1px solid;
      }

      .urgence-info-card {
        border-color: rgba(220,38,38,0.1);
      }

      .vital-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 0;
        border-bottom: 1px solid var(--border);
        font-size: 13.5px;
      }

      .vital-row:last-child { border-bottom: none; }

      .vital-label {
        color: var(--text-3);
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      @media print {
        .page-header, #sidebar, #topbar, #bottom-nav, #urgence-lock,
        .btn-danger, .btn-secondary, .btn-ghost, .urgence-search-card { display: none !important; }
        .urgence-critical-banner { background: #fee2e2 !important; color: #991b1b !important; -webkit-print-color-adjust: exact; }
      }
    </style>
  `;
}

function skeletonRows(n) {
  return Array.from({ length: n }, (_, i) => `
    <div class="vital-row">
      <div class="skeleton" style="height:12px;width:${60 + i*10}px;border-radius:4px"></div>
      <div class="skeleton" style="height:12px;width:80px;border-radius:4px"></div>
    </div>
  `).join('');
}

const demoPatients = {
  LEMBA: {
    id: 'P-2024-001', prenom: 'Paul', nom: 'LEMBA',
    ddn: '1975-03-15', sexe: 'M', groupe_sanguin: 'O+',
    telephone: '+237 690 112 233', adresse: 'Bastos, Yaoundé',
    allergies: ['Pénicilline', 'Latex', 'Aspirine'],
    antecedents: ['Diabète type 2', 'Hypertension artérielle'],
    traitements: ['Metformine 850mg (2x/jour)', 'Amlodipine 5mg (1x/jour)', 'Lisinopril 10mg (1x/jour)'],
    constantes: { tension: '145/92', pouls: '88', temp: '36.8', sat: '97%' },
    contact_urgence: 'Marie LEMBA — +237 677 445 566',
  },
  ABENA: {
    id: 'P-2024-042', prenom: 'Claire', nom: 'ABENA MEKO',
    ddn: '1990-11-28', sexe: 'F', groupe_sanguin: 'A+',
    telephone: '+237 655 887 004', adresse: 'Biyem-Assi, Yaoundé',
    allergies: ['Sulfamides'],
    antecedents: ['Asthme bronchique', 'Allergie saisonnière'],
    traitements: ['Salbutamol spray (si besoin)', 'Béclométhasone 100µg (matin/soir)'],
    constantes: { tension: '118/76', pouls: '72', temp: '37.1', sat: '99%' },
    contact_urgence: 'Jean ABENA — +237 699 234 567',
  },
  NJOYA: {
    id: 'P-2024-118', prenom: 'Ibrahim', nom: 'NJOYA',
    ddn: '1963-07-04', sexe: 'M', groupe_sanguin: 'B-',
    telephone: '+237 696 003 412', adresse: 'Ngousso, Yaoundé',
    allergies: ['Codéine', 'Morphine', 'AINS'],
    antecedents: ['Insuffisance rénale chronique stade 3', 'Cardiopathie ischémique', 'AVC (2022)'],
    traitements: ['Atorvastatine 40mg (soir)', 'Clopidogrel 75mg (1x/jour)', 'Furosémide 40mg (matin)'],
    constantes: { tension: '158/98', pouls: '92', temp: '37.4', sat: '94%' },
    contact_urgence: 'Amina NJOYA — +237 694 882 113',
  },
};

let pinEntry = '';

export function mount() {
  if (pinUnlocked) {
    setupDashboard();
    return;
  }
  setupPin();
}

function setupPin() {
  pinEntry = '';

  document.querySelectorAll('.pin-key').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      if (key === '⌫') {
        pinEntry = pinEntry.slice(0, -1);
      } else if (pinEntry.length < 4) {
        pinEntry += key;
      }
      updatePinDots();
      if (pinEntry.length === 4) {
        setTimeout(checkPin, 200);
      }
    });
  });
}

function updatePinDots() {
  for (let i = 1; i <= 4; i++) {
    const dot = document.getElementById(`pin-dot-${i}`);
    if (dot) {
      dot.classList.toggle('filled', i <= pinEntry.length);
      dot.classList.remove('error');
    }
  }
}

function checkPin() {
  if (pinEntry === EMERGENCY_PIN) {
    pinUnlocked = true;
    document.getElementById('urgence-lock').classList.add('hidden');
    document.getElementById('urgence-dashboard').classList.remove('hidden');
    showToast.success('Accès urgence accordé', 'Mode urgence déverrouillé');
    setupDashboard();
  } else {
    for (let i = 1; i <= 4; i++) {
      document.getElementById(`pin-dot-${i}`)?.classList.add('error');
    }
    showToast.error('PIN incorrect', 'Veuillez réessayer');
    setTimeout(() => {
      pinEntry = '';
      updatePinDots();
    }, 600);
  }
}

function setupDashboard() {
  document.getElementById('btn-urgence-search')?.addEventListener('click', () => {
    const query = document.getElementById('urgence-search').value.trim();
    if (query) loadDemoPatient(query.split(' ')[0].toUpperCase());
  });

  document.getElementById('urgence-search')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const query = e.target.value.trim();
      if (query) loadDemoPatient(query.split(' ')[0].toUpperCase());
    }
  });

  document.getElementById('btn-urgence-reset')?.addEventListener('click', () => {
    document.getElementById('urgence-patient-data').classList.add('hidden');
    document.getElementById('urgence-search').value = '';
    currentPatient = null;
  });

  document.getElementById('btn-urgence-alert')?.addEventListener('click', () => {
    showToast.warning('Alerte envoyée !', 'L\'équipe médicale a été notifiée en urgence.');
  });

  // Expose loadDemoPatient globally for onclick attributes
  window.loadDemoPatient = loadDemoPatient;
}

async function loadDemoPatient(key) {
  const patient = demoPatients[key] || demoPatients.LEMBA;
  currentPatient = patient;

  document.getElementById('urgence-patient-data').classList.remove('hidden');

  // Banner
  const banner = document.getElementById('urgence-critical-banner');
  document.getElementById('urgent-patient-name').textContent = `${patient.prenom} ${patient.nom} · ${patient.id}`;

  document.getElementById('urgence-vital-pills').innerHTML = `
    <div class="urgence-pill" style="background:rgba(220,38,38,0.2);color:#FCA5A5;border-color:rgba(220,38,38,0.4)">
      🩸 ${patient.groupe_sanguin}
    </div>
    <div class="urgence-pill" style="background:rgba(234,179,8,0.15);color:#FCD34D;border-color:rgba(234,179,8,0.3)">
      ⚡ ${patient.constantes.tension} mmHg
    </div>
    <div class="urgence-pill" style="background:rgba(5,150,105,0.15);color:#34D399;border-color:rgba(5,150,105,0.3)">
      ❤️ ${patient.constantes.pouls} bpm
    </div>
    <div class="urgence-pill" style="background:rgba(37,99,235,0.15);color:#60A5FA;border-color:rgba(37,99,235,0.3)">
      SpO₂ ${patient.constantes.sat}
    </div>
  `;

  // Identity
  document.getElementById('urgence-identity').innerHTML = `
    <div class="vital-row"><span class="vital-label">Nom complet</span><strong>${patient.prenom} ${patient.nom}</strong></div>
    <div class="vital-row"><span class="vital-label">ID Patient</span><span class="font-mono">${patient.id}</span></div>
    <div class="vital-row"><span class="vital-label">Naissance</span><span>${fmt.date(patient.ddn)} (${getAge(patient.ddn)} ans)</span></div>
    <div class="vital-row"><span class="vital-label">Sexe</span><span>${patient.sexe === 'M' ? 'Masculin' : 'Féminin'}</span></div>
    <div class="vital-row"><span class="vital-label">Groupe sanguin</span>
      <span class="badge" style="background:rgba(220,38,38,0.2);color:#FCA5A5;font-size:13px;font-weight:800">${patient.groupe_sanguin}</span>
    </div>
    <div class="vital-row"><span class="vital-label">Contact urgence</span><span style="font-size:12px">${patient.contact_urgence}</span></div>
  `;

  // Vitals
  document.getElementById('urgence-vitals').innerHTML = `
    <div class="vital-row"><span class="vital-label">Pression artérielle</span>
      <strong style="color:${isHighBP(patient.constantes.tension) ? 'var(--danger)' : 'var(--success)'}">${patient.constantes.tension} mmHg</strong>
    </div>
    <div class="vital-row"><span class="vital-label">Fréquence cardiaque</span><strong>${patient.constantes.pouls} bpm</strong></div>
    <div class="vital-row"><span class="vital-label">Température</span><strong>${patient.constantes.temp}°C</strong></div>
    <div class="vital-row"><span class="vital-label">SpO₂</span>
      <strong style="color:${parseFloat(patient.constantes.sat) < 95 ? 'var(--danger)' : 'var(--success)'}">${patient.constantes.sat}</strong>
    </div>
    <div class="vital-row"><span class="vital-label">Antécédents</span>
      <div style="text-align:right;font-size:12px">${patient.antecedents.map(a => `<div class="badge badge-gray" style="margin:1px">${a}</div>`).join('')}</div>
    </div>
  `;

  // Allergies
  document.getElementById('urgence-allergies').innerHTML = patient.allergies.length > 0
    ? `
      <div class="alert" style="background:rgba(234,179,8,0.1);border-color:rgba(234,179,8,0.3);color:var(--warning);border-radius:var(--r-md);padding:var(--space-4);margin-bottom:var(--space-3)">
        ${svgIcon('alert_triangle', 16)} <strong>ATTENTION — Contre-indications formelles :</strong>
      </div>
      ${patient.allergies.map(a => `
        <div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border)">
          <span style="color:var(--danger)">⚠</span>
          <span style="font-weight:600;font-size:13px">${a}</span>
        </div>
      `).join('')}
    `
    : `<div style="color:var(--text-3);font-size:13px;padding:var(--space-3)">Aucune allergie connue</div>`;

  // Treatments
  document.getElementById('urgence-traitements').innerHTML = patient.traitements.map(t => `
    <div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border)">
      ${svgIcon('pill', 14, '', 'color:var(--brand-blue)')}
      <span style="font-size:13px">${t}</span>
    </div>
  `).join('');

  // IA analysis
  setTimeout(() => {
    const hasRisk = patient.allergies.length > 0 || isHighBP(patient.constantes.tension);
    document.getElementById('urgence-ia').innerHTML = `
      <div class="${hasRisk ? 'alert alert-warning' : 'alert alert-success'}" style="margin-bottom:var(--space-3)">
        ${svgIcon(hasRisk ? 'alert_triangle' : 'check', 15, 'alert-icon')}
        <strong>${hasRisk ? 'Risques identifiés — Précautions nécessaires' : 'Aucun risque critique immédiat détecté'}</strong>
      </div>
      ${hasRisk ? `
        <ul style="list-style:none;padding:0;margin:0">
          ${patient.allergies.length > 0 ? `<li style="padding:6px 0;color:var(--warning);font-size:13px">⚠ Allergie(s) à surveiller : ${patient.allergies.join(', ')}</li>` : ''}
          ${isHighBP(patient.constantes.tension) ? `<li style="padding:6px 0;color:var(--danger);font-size:13px">🔴 Hypertension élevée (${patient.constantes.tension} mmHg) — surveillance cardiaque recommandée</li>` : ''}
          ${patient.traitements.length > 0 ? `<li style="padding:6px 0;color:var(--text-2);font-size:13px">💊 Vérifier les interactions avec : ${patient.traitements.map(t => t.split(' ')[0]).join(', ')}</li>` : ''}
        </ul>
      ` : `<p style="font-size:13px;color:var(--text-2)">Le patient peut recevoir des soins standards. Consultez le dossier complet pour plus de détails.</p>`}
    `;
  }, 1200);

  document.getElementById('urgence-patient-data').scrollIntoView({ behavior: 'smooth' });
}

function isHighBP(tension) {
  const parts = tension.split('/');
  return parseInt(parts[0]) > 140 || parseInt(parts[1]) > 90;
}

function getAge(ddn) {
  if (!ddn) return '—';
  const diff = Date.now() - new Date(ddn).getTime();
  return Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
}
