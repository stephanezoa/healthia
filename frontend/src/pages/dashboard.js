// ─── Dashboard Page ───
import { authState } from '../js/auth.js';
import { rdv, dme, ia } from '../js/api.js';
import { fmt, svgIcon, skeletonCard } from '../js/utils.js';
import { showToast } from '../js/toast.js';

export function render() {
  const role = authState.getRole()?.toUpperCase();
  const badge = authState.getRoleBadge();
  const greeting = getGreeting();

  return `
    <div class="page-header">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <span class="badge ${badge.cls}">${badge.label}</span>
        </div>
        <h1 class="page-title">${greeting}, ${authState.user?.prenom || authState.displayName() || 'Docteur'} 👋</h1>
        <p class="page-subtitle">Voici votre aperçu du ${fmt.date(new Date().toISOString())}</p>
      </div>
      <button class="btn btn-primary btn-sm" id="dash-refresh">
        ${svgIcon('activity', 14)} Actualiser
      </button>
    </div>

    <!-- Stat cards bento -->
    <div class="bento stagger" id="stat-grid">
      ${skeletonCard(4)}
    </div>

    <!-- Main content grid -->
    <div class="grid-2 mt-6 stagger" id="dash-main">
      <!-- RDV today -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${svgIcon('calendar', 15)} Rendez-vous du jour</div>
            <div class="card-subtitle">Planning en cours</div>
          </div>
          <a href="#/rdv" class="btn btn-ghost btn-sm">Voir tout</a>
        </div>
        <div id="rdv-today-list">
          <div class="skeleton" style="height:80px;border-radius:10px;margin-bottom:8px"></div>
          <div class="skeleton" style="height:80px;border-radius:10px"></div>
        </div>
      </div>

      <!-- Alerts IA -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${svgIcon('alert_triangle', 15)} Alertes actives</div>
            <div class="card-subtitle">Surveillance IA</div>
          </div>
          <a href="#/ia" class="btn btn-ghost btn-sm">IA</a>
        </div>
        <div id="alerts-list">
          <div class="skeleton" style="height:60px;border-radius:10px;margin-bottom:8px"></div>
          <div class="skeleton" style="height:60px;border-radius:10px"></div>
        </div>
      </div>
    </div>

    <!-- Quick actions -->
    <div class="card mt-6">
      <div class="card-header">
        <div class="card-title">Actions rapides</div>
      </div>
      <div class="quick-actions" id="quick-actions">
        ${renderQuickActions(role)}
      </div>
    </div>

    <style>
      .quick-actions {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
        gap: var(--space-3);
      }

      .quick-action {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--space-2);
        padding: var(--space-4);
        background: var(--bg-3);
        border: 1px solid var(--border);
        border-radius: var(--r-md);
        cursor: pointer;
        transition: all var(--t-slow);
        text-decoration: none;
        color: var(--text-2);
        font-size: 13px;
        font-weight: 500;
        text-align: center;
      }

      .quick-action:hover {
        background: var(--surface-hover);
        border-color: var(--border-active);
        color: var(--text);
        transform: translateY(-2px);
        box-shadow: var(--shadow);
      }

      .quick-action-icon {
        width: 44px; height: 44px;
        border-radius: var(--r);
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 2px;
        transition: transform var(--t-spring);
      }

      .quick-action:hover .quick-action-icon { transform: scale(1.1); }

      .rdv-item {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        padding: var(--space-3);
        border-radius: var(--r);
        background: var(--bg-3);
        border: 1px solid var(--border);
        margin-bottom: var(--space-2);
        transition: all var(--t);
      }

      .rdv-item:last-child { margin-bottom: 0; }
      .rdv-item:hover { border-color: var(--glass-border); }

      .rdv-time {
        font-size: 13px;
        font-weight: 700;
        font-family: var(--font-mono);
        color: var(--brand-blue-light);
        min-width: 50px;
        text-align: center;
      }

      .rdv-info { flex: 1; min-width: 0; }
      .rdv-name { font-size: 13.5px; font-weight: 600; }
      .rdv-reason { font-size: 12px; color: var(--text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

      .alert-item {
        display: flex;
        align-items: flex-start;
        gap: var(--space-3);
        padding: var(--space-3);
        border-radius: var(--r);
        background: var(--bg-3);
        border: 1px solid var(--border);
        margin-bottom: var(--space-2);
      }

      .alert-item:last-child { margin-bottom: 0; }

      .alert-item.critical { border-color: var(--danger-border); background: var(--danger-bg); }
      .alert-item.warning { border-color: var(--warning-border); background: var(--warning-bg); }

      .stat-card-blue { --accent-glow: rgba(37,99,235,0.3); }
      .stat-card-green { --accent-glow: rgba(16,185,129,0.3); }
      .stat-card-amber { --accent-glow: rgba(245,158,11,0.3); }
      .stat-card-purple { --accent-glow: rgba(139,92,246,0.3); }
    </style>
  `;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

function renderQuickActions(role) {
  const actions = {
    MEDECIN: [
      { href: '#/dme', icon: 'folder', label: 'Nouveau dossier', color: '#2563EB', bg: 'rgba(37,99,235,0.12)' },
      { href: '#/rdv', icon: 'calendar', label: 'Prendre RDV', color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
      { href: '#/ia', icon: 'brain', label: 'Aide IA', color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' },
      { href: '#/carte', icon: 'nfc', label: 'Scan NFC', color: '#06B6D4', bg: 'rgba(6,182,212,0.12)' },
    ],
    PATIENT: [
      { href: '#/dme', icon: 'folder', label: 'Mon dossier', color: '#2563EB', bg: 'rgba(37,99,235,0.12)' },
      { href: '#/rdv', icon: 'calendar', label: 'Mes RDV', color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
      { href: '#/paiement', icon: 'dollar', label: 'Paiements', color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
      { href: '#/carte', icon: 'qr_code', label: 'Mon QR Code', color: '#06B6D4', bg: 'rgba(6,182,212,0.12)' },
    ],
    ADMIN: [
      { href: '#/admin', icon: 'building', label: 'Établissements', color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
      { href: '#/admin', icon: 'users', label: 'Personnel', color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' },
      { href: '#/carte', icon: 'nfc', label: 'Cartes NFC', color: '#06B6D4', bg: 'rgba(6,182,212,0.12)' },
      { href: '#/ia', icon: 'zap', label: 'Alertes IA', color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
    ],
  };

  const items = actions[role] || actions.PATIENT;
  return items.map(a => `
    <a href="${a.href}" class="quick-action">
      <div class="quick-action-icon" style="background:${a.bg};color:${a.color}">
        ${svgIcon(a.icon, 22)}
      </div>
      ${a.label}
    </a>
  `).join('');
}

export async function mount() {
  const role = authState.getRole()?.toUpperCase();
  const userId = authState.user?.id;

  // Load stats
  try {
    await loadStats(role, userId);
  } catch (e) {
    console.warn('Stats not available:', e);
    showDemoStats(role);
  }

  // Load RDV today
  try {
    await loadTodayRdv(role, userId);
  } catch (e) {
    showDemoRdv();
  }

  // Load AI Alerts (médecin only)
  if (role === 'MEDECIN' || role === 'ADMIN' || role === 'SUPER_ADMIN') {
    try {
      await loadAlertes(userId);
    } catch (e) {
      showDemoAlerts();
    }
  } else {
    document.getElementById('alerts-list').innerHTML = `
      <div class="empty-state" style="padding:24px">
        <div class="empty-subtitle">Réservé aux médecins</div>
      </div>
    `;
  }

  document.getElementById('dash-refresh')?.addEventListener('click', () => {
    showToast.info('Actualisation', 'Données mises à jour');
    mount();
  });
}

async function loadStats(role, userId) {
  try {
    const data = await import('../js/api.js').then(m => m.auth.getDashboard());
    const dash = data.dashboard || {};
    
    const grid = document.getElementById('stat-grid');
    if (!grid) return;
    
    let stats = [];
    if (role === 'MEDECIN' || role === 'INFIRMIER') {
      stats = [
        { label: 'Patients suivis', value: dash.patients_suivis || 0, change: 'Total', up: true, icon: 'users', cls: 'stat-card-blue' },
        { label: 'RDV aujourd\'hui', value: dash.rdv_aujourd_hui || 0, change: 'Prévus', up: true, icon: 'calendar', cls: 'stat-card-green' },
      ];
    } else if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
      stats = [
        { label: 'Patients total', value: dash.patients_total || 0, change: 'Actifs', up: true, icon: 'heart', cls: 'stat-card-amber' },
        { label: 'Revenus', value: (dash.revenus_total || 0).toLocaleString() + ' XAF', change: 'Total', up: true, icon: 'dollar', cls: 'stat-card-green' },
        { label: 'Alertes stock', value: dash.alertes_stock || 0, change: 'À traiter', up: false, icon: 'alert_triangle', cls: 'stat-card-purple' },
      ];
    } else if (role === 'PHARMACIEN') {
      stats = [
        { label: 'Médicaments', value: dash.medicaments_total || 0, change: 'Total', up: true, icon: 'pill', cls: 'stat-card-blue' },
        { label: 'Ruptures', value: dash.ruptures || 0, change: 'Urgent', up: false, icon: 'alert_triangle', cls: 'stat-card-purple' },
        { label: 'Stock Faible', value: dash.stock_faible || 0, change: 'À commander', up: false, icon: 'alert_triangle', cls: 'stat-card-amber' },
      ];
    } else { // PATIENT
      stats = [
        { label: 'Prochains RDV', value: (dash.prochains_rdv || []).length, change: 'À venir', up: true, icon: 'calendar', cls: 'stat-card-green' },
      ];
    }
    
    grid.innerHTML = stats.map(s => `
      <div class="stat-card ${s.cls} stagger">
        <div class="stat-label">${s.label}</div>
        <div class="stat-value">${s.value}</div>
        <div class="stat-change ${s.up ? 'up' : 'down'}">
          ${svgIcon(s.up ? 'trending_up' : 'alert_triangle', 12)}
          <span>${s.change}</span>
        </div>
        <div class="stat-icon">${svgIcon(s.icon, 52)}</div>
      </div>
    `).join('');
    
  } catch (e) {
    console.error('Failed to load dashboard:', e);
    showDemoStats(role);
  }
}

function showDemoStats(role) {
  const grid = document.getElementById('stat-grid');
  if (!grid) return;

  const stats = role === 'MEDECIN' ? [
    { label: 'Patients suivis', value: '247', change: '+12', up: true, icon: 'users', cls: 'stat-card-blue' },
    { label: 'RDV aujourd\'hui', value: '8', change: '3 restants', up: true, icon: 'calendar', cls: 'stat-card-green' },
    { label: 'Prescriptions', value: '1,204', change: '+34 ce mois', up: true, icon: 'pill', cls: 'stat-card-amber' },
    { label: 'Alertes IA', value: '3', change: '2 critiques', up: false, icon: 'zap', cls: 'stat-card-purple' },
  ] : role === 'ADMIN' ? [
    { label: 'Établissements', value: '12', change: '+2 ce mois', up: true, icon: 'building', cls: 'stat-card-blue' },
    { label: 'Personnel actif', value: '89', change: '+5 nouveaux', up: true, icon: 'users', cls: 'stat-card-green' },
    { label: 'Patients total', value: '3,847', change: '+127 ce mois', up: true, icon: 'heart', cls: 'stat-card-amber' },
    { label: 'Alertes système', value: '2', change: 'À traiter', up: false, icon: 'alert_triangle', cls: 'stat-card-purple' },
  ] : [
    { label: 'Mes consultations', value: '18', change: 'Ce mois', up: true, icon: 'stethoscope', cls: 'stat-card-blue' },
    { label: 'Mes RDV', value: '2', change: 'À venir', up: true, icon: 'calendar', cls: 'stat-card-green' },
    { label: 'Ordonnances', value: '5', change: '2 actives', up: true, icon: 'pill', cls: 'stat-card-amber' },
    { label: 'Paiements', value: '47.5K', change: 'FCFA', up: true, icon: 'dollar', cls: 'stat-card-purple' },
  ];

  grid.innerHTML = stats.map(s => `
    <div class="stat-card ${s.cls} stagger">
      <div class="stat-label">${s.label}</div>
      <div class="stat-value">${s.value}</div>
      <div class="stat-change ${s.up ? 'up' : 'down'}">
        ${svgIcon(s.up ? 'trending_up' : 'alert_triangle', 12)}
        <span>${s.change}</span>
      </div>
      <div class="stat-icon">${svgIcon(s.icon, 52)}</div>
    </div>
  `).join('');
}

async function loadTodayRdv(role, userId) {
  const list = document.getElementById('rdv-today-list');
  if (!list) return;

  let data;
  try {
    if (role === 'MEDECIN') {
      data = await rdv.getMedecin(userId);
    } else {
      data = await rdv.getPatient(userId);
    }
    const appointments = data?.rdvs || data?.appointments || [];
    const today = new Date().toDateString();
    const todayRdv = appointments.filter(r => new Date(r.appointment_date).toDateString() === today);
    renderRdvList(list, todayRdv);
  } catch {
    showDemoRdv();
  }
}

function showDemoRdv() {
  const list = document.getElementById('rdv-today-list');
  if (!list) return;
  const demo = [
    { time: '09:00', name: 'Patient Martin D.', reason: 'Consultation générale', status: 'confirmed' },
    { time: '10:30', name: 'Patient Aissatou K.', reason: 'Suivi diabète', status: 'pending' },
    { time: '14:00', name: 'Patient Ibrahim T.', reason: 'Bilan cardio', status: 'confirmed' },
  ];
  list.innerHTML = demo.map(r => `
    <div class="rdv-item">
      <div class="rdv-time">${r.time}</div>
      <div class="rdv-info">
        <div class="rdv-name">${r.name}</div>
        <div class="rdv-reason">${r.reason}</div>
      </div>
      <span class="badge ${r.status === 'confirmed' ? 'badge-green' : 'badge-yellow'}">${r.status === 'confirmed' ? 'Confirmé' : 'En attente'}</span>
    </div>
  `).join('');
}

function renderRdvList(el, rdvs) {
  if (!rdvs.length) {
    el.innerHTML = `<div class="empty-state" style="padding:24px"><div class="empty-subtitle">Aucun RDV aujourd'hui</div></div>`;
    return;
  }
  el.innerHTML = rdvs.slice(0, 3).map(r => `
    <div class="rdv-item">
      <div class="rdv-time">${fmt.datetime(r.appointment_date).split(' ')[1] || '—'}</div>
      <div class="rdv-info">
        <div class="rdv-name">${r.patient_name || `Patient #${r.patient_id}`}</div>
        <div class="rdv-reason">${r.reason || '—'}</div>
      </div>
      <span class="badge ${r.status === 'confirmed' ? 'badge-green' : 'badge-yellow'}">${r.status || 'En attente'}</span>
    </div>
  `).join('');
}

async function loadAlertes(userId) {
  showDemoAlerts();
}

function showDemoAlerts() {
  const list = document.getElementById('alerts-list');
  if (!list) return;
  const demo = [
    { type: 'critical', title: 'Interaction médicamenteuse', desc: 'Warfarine + Ibuprofène — Patient Koufou M.' },
    { type: 'warning', title: 'Constantes anormales', desc: 'Tension élevée 160/95 — Patient Aminata S.' },
    { type: 'warning', title: 'Vaccin expiré', desc: 'Rappel hépatite B — Patient Oumar D.' },
  ];
  list.innerHTML = demo.map(a => `
    <div class="alert-item ${a.type}">
      <span style="color:${a.type === 'critical' ? 'var(--danger)' : 'var(--warning)'}">
        ${svgIcon('alert_triangle', 16)}
      </span>
      <div>
        <div style="font-size:13px;font-weight:600">${a.title}</div>
        <div style="font-size:12px;color:var(--text-2)">${a.desc}</div>
      </div>
    </div>
  `).join('');
}
