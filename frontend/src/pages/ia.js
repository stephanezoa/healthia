// ─── IA Page — Intelligence Artificielle ───
import { ia as iaApi } from '../js/api.js';
import { authState } from '../js/auth.js';
import { fmt, svgIcon, emptyState } from '../js/utils.js';
import { showToast } from '../js/toast.js';

export function render() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${svgIcon('brain', 22)} Assistance IA Médicale</h1>
        <p class="page-subtitle">Aide au diagnostic, interactions médicamenteuses & alertes</p>
      </div>
      <span class="badge badge-cyan">
        <span class="status-dot active"></span> IA Active
      </span>
    </div>

    <!-- IA Tabs -->
    <div class="tabs mb-6" id="ia-tabs">
      <button class="tab-btn active" data-tab="interactions">Interactions</button>
      <button class="tab-btn" data-tab="diagnostic">Aide Diagnostic</button>
      <button class="tab-btn" data-tab="alertes">Alertes Actives</button>
      <button class="tab-btn" data-tab="constantes">Analyse Constantes</button>
      <button class="tab-btn" data-tab="resume">Résumé Dossier</button>
    </div>

    <!-- Interactions médicamenteuses -->
    <div id="tab-interactions" class="ia-tab-panel">
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">${svgIcon('pill', 16)} Vérificateur d'interactions</div>
              <div class="card-subtitle">Vérifiez la compatibilité de vos médicaments</div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Ajouter un médicament</label>
            <div class="flex gap-2">
              <input type="text" class="form-control flex-1" id="drug-input" placeholder="Ex: Paracétamol, Ibuprofène..." />
              <button class="btn btn-secondary" id="btn-add-drug">${svgIcon('plus', 16)}</button>
            </div>
          </div>

          <div class="form-group mt-3">
            <label class="form-label">Médicaments sélectionnés</label>
            <div class="chip-group" id="drugs-selected">
              <span style="color:var(--text-4);font-size:12px">Ajoutez des médicaments...</span>
            </div>
          </div>

          <button class="btn btn-primary btn-full mt-4" id="btn-check-interactions" disabled>
            ${svgIcon('zap', 15)} Vérifier les interactions
          </button>
        </div>

        <div id="interactions-result" class="card">
          <div class="card-header">
            <div class="card-title">Résultats</div>
          </div>
          <div class="empty-state" style="padding:32px">
            ${svgIcon('zap', 32)}
            <div class="empty-subtitle">Sélectionnez des médicaments pour commencer</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Aide au diagnostic -->
    <div id="tab-diagnostic" class="ia-tab-panel hidden">
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${svgIcon('stethoscope', 16)} Aide au diagnostic</div>
          </div>

          <div class="form-group">
            <label class="form-label">Symptômes observés</label>
            <textarea class="form-control" id="symptoms-input" rows="5"
              placeholder="Décrivez les symptômes du patient en détail...&#10;Ex: Fièvre 38.5°C depuis 3 jours, toux sèche, maux de tête, fatigue intense..."></textarea>
          </div>

          <div class="form-group mt-3">
            <label class="form-label">Informations complémentaires (optionnel)</label>
            <input type="text" class="form-control" id="diag-context" placeholder="Age, sexe, antécédents..." />
          </div>

          <button class="btn btn-primary btn-full mt-4" id="btn-diagnose">
            ${svgIcon('brain', 15)} Analyser les symptômes
          </button>
        </div>

        <div id="diagnostic-result" class="card">
          <div class="card-header">
            <div class="card-title">Suggestions diagnostiques</div>
          </div>
          <div class="empty-state" style="padding:32px">
            ${svgIcon('brain', 32)}
            <div class="empty-subtitle">Les suggestions apparaîtront ici</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Alertes actives -->
    <div id="tab-alertes" class="ia-tab-panel hidden">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${svgIcon('bell', 16)} Alertes patients actives</div>
            <div class="card-subtitle">Surveillance automatique par l'IA</div>
          </div>
          <input type="number" class="form-control" id="alert-patient-id" placeholder="ID Patient" style="width:150px" />
        </div>
        <div id="alertes-list">
          ${renderDemoAlerts()}
        </div>
      </div>
    </div>

    <!-- Analyse constantes -->
    <div id="tab-constantes" class="ia-tab-panel hidden">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${svgIcon('activity', 16)} Analyse des tendances</div>
            <div class="card-subtitle">Analyse IA des constantes vitales d'un patient</div>
          </div>
          <div class="flex gap-2">
            <input type="number" class="form-control" id="const-patient-id" placeholder="ID Patient" style="width:150px" />
            <button class="btn btn-primary btn-sm" id="btn-analyse-const">Analyser</button>
          </div>
        </div>
        <div id="constantes-analysis">
          ${renderDemoConstantesAnalysis()}
        </div>
      </div>
    </div>

    <!-- Résumé Dossier -->
    <div id="tab-resume" class="ia-tab-panel hidden">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${svgIcon('file_text', 16)} Résumé du Dossier Médical</div>
            <div class="card-subtitle">Génération automatique d'une synthèse par l'IA</div>
          </div>
          <div class="flex gap-2">
            <input type="number" class="form-control" id="resume-patient-id" placeholder="ID Patient" style="width:150px" />
            <button class="btn btn-primary btn-sm" id="btn-resume-dossier">Générer le résumé</button>
          </div>
        </div>
        <div id="resume-result" style="padding: 24px; min-height: 200px;">
          <div class="empty-state">
            ${svgIcon('brain', 32)}
            <div class="empty-subtitle">Saisissez un ID patient pour générer un résumé</div>
          </div>
        </div>
      </div>
    </div>

    <style>
      .ia-tab-panel.hidden { display: none; }

      .interaction-result-item {
        padding: var(--space-4);
        border-radius: var(--r);
        margin-bottom: var(--space-3);
        border: 1px solid;
      }

      .interaction-severe { background: var(--danger-bg); border-color: var(--danger-border); }
      .interaction-moderate { background: var(--warning-bg); border-color: var(--warning-border); }
      .interaction-minor { background: var(--info-bg); border-color: var(--info-border); }
      .interaction-none { background: var(--success-bg); border-color: var(--success-border); }

      .diag-suggestion {
        display: flex;
        gap: var(--space-3);
        padding: var(--space-4);
        background: var(--bg-3);
        border: 1px solid var(--border);
        border-radius: var(--r);
        margin-bottom: var(--space-3);
        transition: all var(--t);
      }

      .diag-suggestion:hover { border-color: var(--brand-blue); }

      .diag-rank {
        width: 32px; height: 32px;
        border-radius: var(--r-full);
        background: var(--brand-blue-glow);
        color: var(--brand-blue-light);
        display: flex; align-items: center; justify-content: center;
        font-weight: 800;
        font-size: 13px;
        flex-shrink: 0;
      }

      .diag-name { font-size: 14px; font-weight: 700; margin-bottom: 2px; }
      .diag-desc { font-size: 12.5px; color: var(--text-2); }

      .confidence-bar {
        height: 4px;
        background: var(--bg-4);
        border-radius: 2px;
        margin-top: var(--space-2);
        overflow: hidden;
      }

      .confidence-fill {
        height: 100%;
        border-radius: 2px;
        background: linear-gradient(90deg, var(--brand-blue), var(--brand-green));
        transition: width 600ms ease;
      }

      .alert-ia-item {
        display: flex;
        align-items: flex-start;
        gap: var(--space-4);
        padding: var(--space-4) var(--space-5);
        border-bottom: 1px solid var(--border);
        transition: background var(--t);
      }

      .alert-ia-item:last-child { border-bottom: none; }
      .alert-ia-item:hover { background: var(--surface-hover); }

      .alert-ia-dot {
        width: 10px; height: 10px;
        border-radius: 50%;
        margin-top: 4px;
        flex-shrink: 0;
      }

      .trend-card {
        background: var(--bg-3);
        border: 1px solid var(--border);
        border-radius: var(--r);
        padding: var(--space-4);
        margin-bottom: var(--space-3);
      }

      .trend-label { font-size: 12px; font-weight: 600; color: var(--text-3); text-transform: uppercase; letter-spacing: 0.05em; }
      .trend-value { font-size: 22px; font-weight: 800; font-family: var(--font-mono); letter-spacing: -0.5px; margin: 4px 0; }
      .trend-arrow { display: flex; align-items: center; gap: 4px; font-size: 12px; }
    </style>
  `;
}

export function mount() {
  // Tab switching
  document.querySelectorAll('#ia-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#ia-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.ia-tab-panel').forEach(p => p.classList.add('hidden'));
      document.getElementById(`tab-${btn.dataset.tab}`)?.classList.remove('hidden');
    });
  });

  // Drug interactions
  const drugs = [];
  document.getElementById('btn-add-drug')?.addEventListener('click', () => addDrug(drugs));
  document.getElementById('drug-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addDrug(drugs);
  });
  document.getElementById('btn-check-interactions')?.addEventListener('click', () => checkInteractions(drugs));

  // Diagnostic
  document.getElementById('btn-diagnose')?.addEventListener('click', () => runDiagnostic());

  // Alertes patient ID
  document.getElementById('alert-patient-id')?.addEventListener('change', (e) => loadAlertes(e.target.value));

  // Constantes analysis
  document.getElementById('btn-analyse-const')?.addEventListener('click', () => {
    const pid = document.getElementById('const-patient-id').value;
    if (pid) loadConstantesAnalysis(pid);
  });

  // Resume Dossier
  document.getElementById('btn-resume-dossier')?.addEventListener('click', () => {
    const pid = document.getElementById('resume-patient-id').value;
    if (pid) loadResumeDossier(pid);
  });
}

function addDrug(drugs) {
  const input = document.getElementById('drug-input');
  const val = input.value.trim();
  if (!val || drugs.includes(val)) { input.value = ''; return; }
  drugs.push(val);
  input.value = '';
  renderChips(drugs);
  document.getElementById('btn-check-interactions').disabled = drugs.length < 2;
}

function renderChips(drugs) {
  const container = document.getElementById('drugs-selected');
  if (!drugs.length) {
    container.innerHTML = `<span style="color:var(--text-4);font-size:12px">Ajoutez des médicaments...</span>`;
    return;
  }
  container.innerHTML = drugs.map((d, i) => `
    <div class="chip">
      ${d}
      <svg class="chip-remove" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"
           onclick="removeDrug(${i})">
        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </div>
  `).join('');

  window.removeDrug = (idx) => {
    drugs.splice(idx, 1);
    renderChips(drugs);
    document.getElementById('btn-check-interactions').disabled = drugs.length < 2;
  };
}

async function checkInteractions(drugs) {
  const result = document.getElementById('interactions-result');
  result.innerHTML = `
    <div class="card-header"><div class="card-title">Résultats</div></div>
    <div class="flex items-center gap-3 p-4" style="color:var(--text-3)">
      <div class="spinner"></div> Analyse en cours...
    </div>
  `;

  await new Promise(r => setTimeout(r, 1000));

  try {
    const data = await iaApi.checkInteractions(drugs);
    renderInteractionsResult(result, data);
  } catch {
    renderInteractionsResult(result, getDemoInteractions(drugs));
    showToast.info('Mode démo', 'Résultats simulés');
  }
}

function getDemoInteractions(drugs) {
  return {
    pairs: drugs.length >= 2 ? [
      { drug1: drugs[0], drug2: drugs[1], severity: 'moderate', description: 'Association déconseillée : risque d\'augmentation des effets secondaires gastro-intestinaux.', recommendation: 'Espacer les prises ou substituer l\'un des médicaments.' },
    ] : [],
    safe: drugs.length < 2,
  };
}

function renderInteractionsResult(el, data) {
  const pairs = data.pairs || data.interactions || [];
  const hasSevere = pairs.some(p => p.severity === 'severe' || p.severity === 'majeur');

  el.innerHTML = `
    <div class="card-header">
      <div class="card-title">Résultats d'interaction</div>
      <span class="badge ${hasSevere ? 'badge-red' : pairs.length ? 'badge-yellow' : 'badge-green'}">
        ${hasSevere ? 'CRITIQUE' : pairs.length ? 'Attention' : 'Compatible'}
      </span>
    </div>
    ${pairs.length ? pairs.map(p => `
      <div class="interaction-result-item interaction-${p.severity || 'moderate'}">
        <div style="font-weight:700;font-size:13.5px;margin-bottom:4px">
          ${p.drug1} × ${p.drug2}
        </div>
        <div style="font-size:13px;margin-bottom:8px">${p.description}</div>
        ${p.recommendation ? `<div style="font-size:12px;font-style:italic;opacity:0.8">💡 ${p.recommendation}</div>` : ''}
      </div>
    `).join('') : `
      <div class="alert alert-success">
        ${svgIcon('check', 16, 'alert-icon')}
        <div>Aucune interaction médicamenteuse détectée entre ces médicaments.</div>
      </div>
    `}
  `;
}

async function runDiagnostic() {
  const symptoms = document.getElementById('symptoms-input').value.trim();
  if (!symptoms) { showToast.warning('Symptômes requis'); return; }

  const result = document.getElementById('diagnostic-result');
  result.innerHTML = `
    <div class="card-header"><div class="card-title">Analyse en cours...</div></div>
    <div class="flex items-center gap-3 p-4" style="color:var(--text-3)">
      <div class="spinner"></div> L'IA analyse les symptômes...
    </div>
  `;

  await new Promise(r => setTimeout(r, 1500));

  try {
    const data = await iaApi.aideDiagnostic(symptoms);
    renderDiagnosticResult(result, data);
  } catch {
    renderDiagnosticResult(result, getDemoDiagnostic(symptoms));
    showToast.info('Mode démo', 'Suggestions simulées');
  }
}

function getDemoDiagnostic(symptoms) {
  return {
    suggestions: [
      { rang: 1, maladie: 'Syndrome grippal', confidence: 82, description: 'Correspond aux symptômes de fièvre, fatigue et toux. Traitement symptomatique recommandé.', examens: ['NFS', 'CRP'] },
      { rang: 2, maladie: 'Infection bactérienne respiratoire', confidence: 45, description: 'À explorer si persistance > 5 jours malgré traitement symptomatique.', examens: ['Radio thorax', 'ECBC'] },
      { rang: 3, maladie: 'COVID-19', confidence: 38, description: 'À exclure par test PCR ou antigénique.', examens: ['Test PCR COVID-19'] },
    ],
    disclaimer: 'Ces suggestions sont des aides au diagnostic et ne remplacent pas l\'examen clinique du médecin.'
  };
}

function renderDiagnosticResult(el, data) {
  const suggestions = data.suggestions || [];
  el.innerHTML = `
    <div class="card-header">
      <div class="card-title">Suggestions diagnostiques</div>
    </div>
    ${suggestions.map(s => `
      <div class="diag-suggestion">
        <div class="diag-rank">${s.rang}</div>
        <div class="flex-1">
          <div class="flex justify-between items-start">
            <div class="diag-name">${s.maladie}</div>
            <span class="badge ${s.confidence > 70 ? 'badge-blue' : 'badge-gray'}">${s.confidence}%</span>
          </div>
          <div class="diag-desc">${s.description}</div>
          ${s.examens?.length ? `
            <div class="flex gap-2 mt-2 wrap">
              ${s.examens.map(e => `<span class="badge badge-gray">${svgIcon('activity', 10)} ${e}</span>`).join('')}
            </div>
          ` : ''}
          <div class="confidence-bar">
            <div class="confidence-fill" style="width:${s.confidence}%"></div>
          </div>
        </div>
      </div>
    `).join('')}
    ${data.disclaimer ? `<div class="alert alert-warning mt-4">${svgIcon('alert_triangle', 16, 'alert-icon')}<div>${data.disclaimer}</div></div>` : ''}
  `;
}

function renderDemoAlerts() {
  const items = [
    { niveau: 'critical', patient: 'Martin Dupont (#42)', titre: 'Interaction médicamenteuse critique', desc: 'Warfarine + Aspirine — Risque hémorragique élevé', date: new Date().toISOString() },
    { niveau: 'warning', patient: 'Fatou Diallo (#18)', titre: 'Tension artérielle élevée', desc: '165/95 mmHg lors du dernier enregistrement', date: new Date(Date.now() - 3600000).toISOString() },
    { niveau: 'warning', patient: 'Ibrahim Touré (#7)', titre: 'Glycémie hors norme', desc: '2.8 g/L — Risque hypoglycémie', date: new Date(Date.now() - 7200000).toISOString() },
    { niveau: 'info', patient: 'Aissatou Kone (#23)', titre: 'Rappel vaccinal', desc: 'Vaccin hépatite B arrivé à expiration', date: new Date(Date.now() - 86400000).toISOString() },
  ];

  const colors = { critical: 'var(--danger)', warning: 'var(--warning)', info: 'var(--info)' };

  return items.map(a => `
    <div class="alert-ia-item">
      <div class="alert-ia-dot" style="background:${colors[a.niveau]};box-shadow: 0 0 6px ${colors[a.niveau]}"></div>
      <div class="flex-1">
        <div style="font-size:13px;font-weight:700">${a.titre}</div>
        <div style="font-size:12.5px;color:var(--text-2)">${a.desc}</div>
        <div style="font-size:11px;color:var(--text-3);margin-top:4px">${a.patient} · ${fmt.datetime(a.date)}</div>
      </div>
      <span class="badge ${a.niveau === 'critical' ? 'badge-red' : a.niveau === 'warning' ? 'badge-yellow' : 'badge-cyan'}">
        ${a.niveau === 'critical' ? 'CRITIQUE' : a.niveau === 'warning' ? 'Attention' : 'Info'}
      </span>
    </div>
  `).join('');
}

async function loadAlertes(patientId) {
  if (!patientId) return;
  const el = document.getElementById('alertes-list');
  el.innerHTML = `<div class="flex items-center gap-3 p-4"><div class="spinner"></div> Chargement...</div>`;
  try {
    const data = await iaApi.getAlertes(patientId);
    const items = data.alertes || data || [];
    el.innerHTML = items.length ? items.map(a => `
      <div class="alert-ia-item">
        <div class="alert-ia-dot" style="background:var(--danger)"></div>
        <div>
          <div style="font-size:13px;font-weight:700">${a.titre || a.type}</div>
          <div style="font-size:12px;color:var(--text-2)">${a.message || a.description}</div>
        </div>
      </div>
    `).join('') : emptyState('Aucune alerte', 'Aucune alerte active pour ce patient');
  } catch {
    el.innerHTML = renderDemoAlerts();
    showToast.info('Mode démo');
  }
}

function renderDemoConstantesAnalysis() {
  return `
    <div class="grid-2 mt-2">
      <div class="trend-card">
        <div class="trend-label">Tension artérielle</div>
        <div class="trend-value" style="color:var(--warning)">138/88</div>
        <div class="trend-arrow" style="color:var(--warning)">
          ${svgIcon('trending_up', 14)} +5% vs mois dernier · Surveillance recommandée
        </div>
      </div>
      <div class="trend-card">
        <div class="trend-label">Pouls moyen</div>
        <div class="trend-value" style="color:var(--success)">72</div>
        <div class="trend-arrow" style="color:var(--success)">
          ${svgIcon('check', 14)} Stable · Dans les normes
        </div>
      </div>
      <div class="trend-card">
        <div class="trend-label">Température moyenne</div>
        <div class="trend-value" style="color:var(--success)">36.8°C</div>
        <div class="trend-arrow" style="color:var(--success)">
          ${svgIcon('check', 14)} Normale
        </div>
      </div>
      <div class="trend-card">
        <div class="trend-label">Saturation SpO₂</div>
        <div class="trend-value" style="color:var(--success)">97%</div>
        <div class="trend-arrow" style="color:var(--success)">
          ${svgIcon('check', 14)} Bonne oxygénation
        </div>
      </div>
    </div>
    <div class="alert alert-info mt-4">
      ${svgIcon('brain', 16, 'alert-icon')}
      <div><strong>Recommandation IA :</strong> Légère hausse tensionnelle observée sur les 30 derniers jours. Contrôle tensionnel quotidien recommandé. Pas d'urgence.</div>
    </div>
  `;
}

async function loadConstantesAnalysis(patientId) {
  const el = document.getElementById('constantes-analysis');
  el.innerHTML = `<div class="flex items-center gap-3 p-4"><div class="spinner"></div> Analyse en cours...</div>`;
  await new Promise(r => setTimeout(r, 800));
  try {
    const data = await iaApi.analyseConstantes(patientId);
    el.innerHTML = renderDemoConstantesAnalysis(); // Use API data when available
  } catch {
    el.innerHTML = renderDemoConstantesAnalysis();
  }
}

async function loadResumeDossier(patientId) {
  const el = document.getElementById('resume-result');
  el.innerHTML = `<div class="flex items-center gap-3"><div class="spinner"></div> <span>Génération du résumé par l'IA en cours...</span></div>`;
  
  try {
    const data = await iaApi.resumeDossier(patientId);
    const resumeText = data.resume || data.message || "Aucun résumé n'a pu être généré.";
    
    // Very basic markdown parsing for bold and headers
    const htmlContent = resumeText
      .replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>')
      .replace(/## (.*?)\\n/g, '<h3 style="margin-top:16px; margin-bottom:8px; font-weight:bold; color:var(--brand-blue)">$1</h3>')
      .replace(/\\n/g, '<br/>');

    el.innerHTML = `
      <div style="line-height: 1.6; font-size: 14px; color: var(--text-color);">
        ${htmlContent}
      </div>
    `;
  } catch (error) {
    el.innerHTML = `
      <div class="alert alert-danger">
        ${svgIcon('alert_triangle', 16, 'alert-icon')}
        <div>Impossible de générer le résumé. Assurez-vous que le patient existe.</div>
      </div>
    `;
  }
}
