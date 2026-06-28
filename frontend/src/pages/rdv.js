// ─── RDV Page — Rendez-vous ───
import { rdv as rdvApi } from '../js/api.js';
import { authState } from '../js/auth.js';
import { fmt, svgIcon, emptyState, modal, closeModal, renderForm, getFormData } from '../js/utils.js';
import { showToast } from '../js/toast.js';

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

let currentDate = new Date();
let rdvList = [];

export function render() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${svgIcon('calendar', 22)} Rendez-vous</h1>
        <p class="page-subtitle">Gérez votre agenda médical</p>
      </div>
      <button class="btn btn-primary" id="btn-new-rdv">
        ${svgIcon('plus', 15)} Nouveau RDV
      </button>
    </div>

    <!-- View toggle -->
    <div class="flex gap-3 mb-6 items-center flex-wrap">
      <div class="tabs" style="flex:1;min-width:200px">
        <button class="tab-btn active" data-view="list" id="tab-list">Liste</button>
        <button class="tab-btn" data-view="calendar" id="tab-calendar">Calendrier</button>
      </div>
      <div class="filters-row" style="margin:0">
        <select class="form-control btn-sm" id="rdv-filter" style="width:auto;padding:8px 12px">
          <option value="all">Tous</option>
          <option value="confirmed">Confirmés</option>
          <option value="pending">En attente</option>
          <option value="cancelled">Annulés</option>
        </select>
      </div>
    </div>

    <!-- Calendar view (hidden by default) -->
    <div id="view-calendar" class="hidden">
      <div class="card mb-4">
        <div class="calendar-header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
          <button class="icon-btn" id="cal-prev">${svgIcon('chevron_right', 18)}</button>
          <h2 id="cal-month-title" style="font-size:16px;font-weight:700"></h2>
          <button class="icon-btn" id="cal-next">${svgIcon('chevron_right', 18)}</button>
        </div>
        <div class="calendar-grid" id="cal-grid"></div>
      </div>
      <div id="cal-selected-rdv"></div>
    </div>

    <!-- List view -->
    <div id="view-list">
      <div id="rdv-list-container">
        <div class="stagger">
          ${[1,2,3].map(()=>`<div class="skeleton" style="height:90px;border-radius:14px;margin-bottom:12px"></div>`).join('')}
        </div>
      </div>
    </div>

    <style>
      .rdv-card {
        display: flex;
        gap: var(--space-4);
        align-items: flex-start;
        padding: var(--space-4) var(--space-5);
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--r-lg);
        margin-bottom: var(--space-3);
        transition: all var(--t-slow);
        position: relative;
        overflow: hidden;
      }

      .rdv-card::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 3px;
        border-radius: 2px;
        background: var(--brand-blue);
      }

      .rdv-card.confirmed::before { background: var(--success); }
      .rdv-card.pending::before { background: var(--warning); }
      .rdv-card.cancelled::before { background: var(--danger); opacity: 0.5; }
      .rdv-card.cancelled { opacity: 0.6; }

      .rdv-card:hover { border-color: var(--glass-border); box-shadow: var(--shadow); }

      .rdv-date-block {
        min-width: 58px;
        text-align: center;
        background: var(--bg-3);
        border: 1px solid var(--border);
        border-radius: var(--r);
        padding: var(--space-2);
      }

      .rdv-day { font-size: 26px; font-weight: 800; line-height: 1; letter-spacing: -1px; }
      .rdv-month { font-size: 10.5px; font-weight: 600; color: var(--text-3); text-transform: uppercase; letter-spacing: 0.05em; }

      .rdv-details { flex: 1; min-width: 0; }
      .rdv-time-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 12px;
        font-weight: 700;
        font-family: var(--font-mono);
        color: var(--brand-blue-light);
        margin-bottom: var(--space-1);
      }

      .rdv-title { font-size: 15px; font-weight: 700; margin-bottom: 2px; }
      .rdv-meta { font-size: 12.5px; color: var(--text-3); }

      .rdv-actions { display: flex; gap: var(--space-2); flex-shrink: 0; flex-wrap: wrap; }

      .cal-prev svg { transform: rotate(180deg); }
    </style>
  `;
}

export async function mount() {
  // Load RDV data
  await loadRdv();

  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const view = btn.dataset.view;
      document.getElementById('view-list').classList.toggle('hidden', view !== 'list');
      document.getElementById('view-calendar').classList.toggle('hidden', view !== 'calendar');
      if (view === 'calendar') renderCalendar();
    });
  });

  // New RDV
  document.getElementById('btn-new-rdv')?.addEventListener('click', () => showNewRdvForm());

  // Filter
  document.getElementById('rdv-filter')?.addEventListener('change', (e) => {
    renderList(e.target.value);
  });

  // Calendar nav
  document.getElementById('cal-prev')?.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
  });
  document.getElementById('cal-next')?.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
  });
}

async function loadRdv() {
  const uid = authState.user?.id;
  const role = authState.getRole()?.toUpperCase();
  try {
    const data = role === 'MEDECIN' ? await rdvApi.getMedecin(uid) : await rdvApi.getPatient(uid);
    rdvList = data?.rdvs || data?.appointments || data || [];
    renderList('all');
  } catch {
    rdvList = getDemoRdv();
    renderList('all');
    showToast.info('Mode démo', 'RDV de démonstration');
  }
}

function getDemoRdv() {
  const today = new Date();
  return [
    { id: 1, patient_id: 1, medecin_id: 2, appointment_date: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 9, 0).toISOString(), reason: 'Consultation générale', status: 'confirmed', patient_name: 'Martin Dupont', medecin_name: 'Dr. Kouam' },
    { id: 2, patient_id: 1, medecin_id: 2, appointment_date: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 14, 30).toISOString(), reason: 'Suivi traitement', status: 'pending', patient_name: 'Aissatou Kone', medecin_name: 'Dr. Kouam' },
    { id: 3, patient_id: 3, medecin_id: 2, appointment_date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2, 10, 0).toISOString(), reason: 'Bilan sanguin', status: 'confirmed', patient_name: 'Ibrahim Touré', medecin_name: 'Dr. Mballa' },
    { id: 4, patient_id: 4, medecin_id: 2, appointment_date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3, 11, 0).toISOString(), reason: 'Contrôle tension', status: 'cancelled', patient_name: 'Fatou Diallo', medecin_name: 'Dr. Kouam' },
  ];
}

function renderList(filter) {
  const container = document.getElementById('rdv-list-container');
  if (!container) return;

  let items = rdvList;
  if (filter !== 'all') items = items.filter(r => r.status === filter);

  if (!items.length) {
    container.innerHTML = emptyState('Aucun rendez-vous', 'Aucun RDV correspondant', svgIcon('calendar', 28));
    return;
  }

  // Sort by date
  items = [...items].sort((a, b) => new Date(b.appointment_date) - new Date(a.appointment_date));

  container.innerHTML = `<div class="stagger">${items.map(r => renderRdvCard(r)).join('')}</div>`;

  // Bind actions
  items.forEach(r => {
    document.getElementById(`btn-confirm-${r.id}`)?.addEventListener('click', () => confirmRdv(r.id));
    document.getElementById(`btn-cancel-${r.id}`)?.addEventListener('click', () => cancelRdv(r.id));
  });
}

function renderRdvCard(r) {
  const d = new Date(r.appointment_date);
  const day = d.getDate();
  const month = MONTHS[d.getMonth()].slice(0, 3);
  const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const statusLabel = { confirmed: 'Confirmé', pending: 'En attente', cancelled: 'Annulé' };
  const statusBadge = { confirmed: 'badge-green', pending: 'badge-yellow', cancelled: 'badge-red' };
  const isPast = d < new Date();

  return `
    <div class="rdv-card ${r.status}">
      <div class="rdv-date-block">
        <div class="rdv-day">${day}</div>
        <div class="rdv-month">${month}</div>
      </div>
      <div class="rdv-details">
        <div class="rdv-time-badge">${svgIcon('activity', 11)} ${time}</div>
        <div class="rdv-title">${r.reason || 'Consultation'}</div>
        <div class="rdv-meta">
          ${r.patient_name ? `${svgIcon('users', 11)} ${r.patient_name}` : ''}
          ${r.medecin_name ? ` · ${svgIcon('stethoscope', 11)} ${r.medecin_name}` : ''}
        </div>
      </div>
      <div class="rdv-actions">
        <span class="badge ${statusBadge[r.status] || 'badge-gray'}">${statusLabel[r.status] || r.status}</span>
        ${!isPast && r.status === 'pending' && (authState.isMedecin() || authState.isAdmin()) ? `
          <button class="btn btn-success btn-sm" id="btn-confirm-${r.id}">${svgIcon('check', 13)} Confirmer</button>
        ` : ''}
        ${!isPast && r.status !== 'cancelled' ? `
          <button class="btn btn-danger btn-sm" id="btn-cancel-${r.id}">${svgIcon('x', 13)}</button>
        ` : ''}
      </div>
    </div>
  `;
}

async function confirmRdv(id) {
  try {
    await rdvApi.confirmer(id);
    showToast.success('RDV confirmé');
    await loadRdv();
  } catch (err) {
    showToast.error('Erreur', err.message);
  }
}

async function cancelRdv(id) {
  if (!confirm('Annuler ce rendez-vous ?')) return;
  try {
    await rdvApi.annuler(id);
    showToast.warning('RDV annulé');
    await loadRdv();
  } catch (err) {
    showToast.error('Erreur', err.message);
  }
}

function renderCalendar() {
  const grid = document.getElementById('cal-grid');
  const title = document.getElementById('cal-month-title');
  if (!grid || !title) return;

  title.textContent = `${MONTHS[currentDate.getMonth()]} ${currentDate.getFullYear()}`;

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDay = (firstDay.getDay() + 6) % 7; // Monday first

  // Days with RDV
  const rdvDays = new Set(rdvList.map(r => {
    const d = new Date(r.appointment_date);
    if (d.getMonth() === month && d.getFullYear() === year) return d.getDate();
    return null;
  }).filter(Boolean));

  let html = DAYS.map(d => `<div class="cal-header">${d}</div>`).join('');

  const today = new Date();
  // Empty cells before
  for (let i = 0; i < startDay; i++) {
    html += `<div class="cal-day other-month"></div>`;
  }

  for (let day = 1; day <= lastDay.getDate(); day++) {
    const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
    const hasRdv = rdvDays.has(day);
    html += `<div class="cal-day ${isToday ? 'today' : ''} ${hasRdv ? 'has-event' : ''}" 
              onclick="selectCalDay(${day})" data-day="${day}">${day}</div>`;
  }

  grid.innerHTML = html;
}

window.selectCalDay = function(day) {
  document.querySelectorAll('.cal-day').forEach(d => d.classList.remove('selected'));
  document.querySelector(`[data-day="${day}"]`)?.classList.add('selected');

  const selected = rdvList.filter(r => {
    const d = new Date(r.appointment_date);
    return d.getDate() === day && d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
  });

  const container = document.getElementById('cal-selected-rdv');
  if (selected.length) {
    container.innerHTML = `
      <h3 class="mb-3 font-bold">${selected.length} RDV le ${day} ${MONTHS[currentDate.getMonth()]}</h3>
      ${selected.map(r => renderRdvCard(r)).join('')}
    `;
  } else {
    container.innerHTML = `<div class="empty-state" style="padding:24px"><div class="empty-subtitle">Aucun RDV ce jour</div></div>`;
  }
};

function showNewRdvForm() {
  const fields = [
    { name: 'patient_id', label: 'ID Patient', type: 'number', required: true, placeholder: '42' },
    { name: 'medecin_id', label: 'ID Médecin', type: 'number', required: true, placeholder: '5' },
    { name: 'appointment_date', label: 'Date et heure', type: 'datetime-local', required: true },
    { name: 'reason', label: 'Motif', required: true, placeholder: 'Ex: Consultation générale' },
  ];

  modal('Nouveau rendez-vous',
    renderForm(fields),
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-primary" id="submit-rdv">Créer le RDV</button>`
  );

  document.getElementById('submit-rdv')?.addEventListener('click', async () => {
    const data = getFormData(fields);
    try {
      await rdvApi.create(data);
      closeModal();
      showToast.success('RDV créé avec succès');
      await loadRdv();
    } catch (err) {
      showToast.error('Erreur', err.message);
    }
  });
}
