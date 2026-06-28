// ─── Admin Page ───
import { admin as adminApi } from '../js/api.js';
import { fmt, svgIcon, emptyState, modal, closeModal, renderForm, getFormData } from '../js/utils.js';
import { showToast } from '../js/toast.js';

export function render() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${svgIcon('settings', 22)} Administration</h1>
        <p class="page-subtitle">Gestion des établissements et du personnel de santé</p>
      </div>
    </div>

    <!-- Tabs -->
    <div class="tabs mb-6">
      <button class="tab-btn active" data-tab="etablissements" id="tab-etab">Établissements</button>
      <button class="tab-btn" data-tab="personnel" id="tab-staff">Personnel médical</button>
      <button class="tab-btn" data-tab="statistiques" id="tab-stats">Statistiques globales</button>
      <button class="tab-btn" data-tab="logs" id="tab-logs">Journaux d'accès (Audit)</button>
    </div>

    <!-- Établissements -->
    <div id="panel-etablissements">
      <div class="page-header" style="margin-bottom:var(--space-4)">
        <div class="search-bar" style="width:280px">
          ${svgIcon('search', 16, 'input-icon')}
          <input type="text" id="etab-search" placeholder="Rechercher un établissement..." />
        </div>
        <button class="btn btn-primary" id="btn-add-etab">
          ${svgIcon('plus', 14)} Nouvel établissement
        </button>
      </div>

      <div id="etab-grid" class="stagger">
        ${[1,2,3].map(()=>`<div class="skeleton" style="height:160px;border-radius:16px"></div>`).join('')}
      </div>
    </div>

    <!-- Personnel -->
    <div id="panel-personnel" class="hidden">
      <div class="page-header" style="margin-bottom:var(--space-4)">
        <div class="search-bar" style="width:280px">
          ${svgIcon('search', 16, 'input-icon')}
          <input type="text" id="staff-search" placeholder="Rechercher un membre..." />
        </div>
        <button class="btn btn-primary" id="btn-add-staff">
          ${svgIcon('plus', 14)} Lier un compte
        </button>
      </div>

      <div class="card">
        <div id="staff-table">
          <div class="skeleton" style="height:300px;border-radius:10px"></div>
        </div>
      </div>
    </div>

    <!-- Statistiques -->
    <div id="panel-statistiques" class="hidden">
      <div class="grid-4 mb-6">
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(37,99,235,0.15);color:#60A5FA">${svgIcon('users', 22)}</div>
          <div class="stat-value">1,242</div>
          <div class="stat-label">Total Patients</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(5,150,105,0.15);color:#34D399">${svgIcon('activity', 22)}</div>
          <div class="stat-value">84</div>
          <div class="stat-label">Consultations / Jour</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(217,119,6,0.15);color:#FBBF24">${svgIcon('pill', 22)}</div>
          <div class="stat-value">412</div>
          <div class="stat-label">Ordonnances Validées</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(16,185,129,0.15);color:#34D399">${svgIcon('dollar', 22)}</div>
          <div class="stat-value">2.4M <span style="font-size:12px;color:var(--text-3)">XAF</span></div>
          <div class="stat-label">Revenus Mensuels</div>
        </div>
      </div>

      <div class="grid-2 mb-6">
        <div class="card">
          <div class="card-header"><div class="card-title">Consultations mensuelles (2026)</div></div>
          <div style="padding:16px;height:240px;display:flex;align-items:flex-end;gap:12px;justify-content:space-around">
            ${[30,45,60,55,75,90].map((h, i) => `
              <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:8px">
                <div style="width:100%;height:${h * 2.2}px;background:linear-gradient(180deg, var(--brand-blue-light) 0%, var(--brand-blue) 100%);border-radius:6px;min-height:10px;position:relative" title="${h} consultations">
                  <span style="position:absolute;top:-20px;left:50%;transform:translateX(-50%);font-size:11px;font-weight:700">${h}</span>
                </div>
                <span style="font-size:11px;color:var(--text-3)">Jan, Fév, Mar, Avr, Mai, Jui`.split(', ')[i] + `</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Types d'établissements</div></div>
          <div style="padding:16px;height:240px;display:flex;flex-direction:column;justify-content:center;gap:16px">
            ${[
              { label: 'Hôpitaux généraux', count: 14, pct: 45, color: '#2563EB' },
              { label: 'Cliniques privées', count: 9, pct: 30, color: '#059669' },
              { label: 'Centres de santé', count: 5, pct: 15, color: '#D97706' },
              { label: 'Pharmacies', count: 3, pct: 10, color: '#7C3AED' }
            ].map(row => `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">
                  <span style="font-weight:600">${row.label} (${row.count})</span>
                  <span style="color:var(--text-3)">${row.pct}%</span>
                </div>
                <div style="width:100%;height:8px;background:var(--bg-4);border-radius:4px;overflow:hidden">
                  <div style="width:${row.pct}%;height:100%;background:${row.color};border-radius:4px"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>

    <!-- Journaux d'accès (Audit Trail) -->
    <div id="panel-logs" class="hidden">
      <div class="card">
        <div class="card-header">
          <div class="card-title">${svgIcon('shield', 16)} Trace d'audit & Journalisation des accès aux DME</div>
          <button class="btn btn-secondary btn-sm" id="btn-export-logs">${svgIcon('download', 12)} Exporter CSV</button>
        </div>
        <div class="table-responsive">
          <table class="table" style="width:100%">
            <thead>
              <tr>
                <th>Horodatage</th>
                <th>Utilisateur / Praticien</th>
                <th>Action</th>
                <th>Patient ciblé</th>
                <th>Adresse IP</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody id="logs-tbody">
              ${[
                { time: '2026-06-28T16:42:15', user: 'Dr. Kouam Jean', action: 'Consultation DME', patient: 'LEMBA Paul (#1)', ip: '197.159.22.41', status: '✓ Succès' },
                { time: '2026-06-28T16:40:02', user: 'Secrétaire Mballa', action: 'Création carte médicale', patient: 'ABENA Marie (#2)', ip: '197.159.22.88', status: '✓ Succès' },
                { time: '2026-06-28T16:38:12', user: 'Infirmier Nkono', action: 'Saisie constantes', patient: 'NJOYA Ibrahim (#3)', ip: '197.159.22.12', status: '✓ Succès' },
                { time: '2026-06-28T16:25:30', user: 'Dr. Fongue Paul', action: 'Tentative accès non autorisé', patient: 'LEMBA Paul (#1)', ip: '197.159.10.5', status: '❌ Rejeté', warning: true },
                { time: '2026-06-28T16:15:00', user: 'Dr. Kouam Jean', action: 'Émission ordonnance', patient: 'LEMBA Paul (#1)', ip: '197.159.22.41', status: '✓ Succès' },
                { time: '2026-06-28T15:58:22', user: 'Admin Systèmes', action: 'Suspension utilisateur #15', patient: '—', ip: '192.168.1.100', status: '✓ Succès' }
              ].map(log => `
                <tr style="${log.warning ? 'background:rgba(220,38,38,0.05)' : ''}">
                  <td class="font-mono text-sm">${fmt.datetime(log.time)}</td>
                  <td><strong>${log.user}</strong></td>
                  <td><span style="font-size:12.5px">${log.action}</span></td>
                  <td><span class="font-bold">${log.patient}</span></td>
                  <td class="font-mono text-sm">${log.ip}</td>
                  <td>
                    <span class="badge ${log.warning ? 'badge-red' : 'badge-green'}">${log.status}</span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <style>
      .etab-card {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--r-xl);
        padding: var(--space-5);
        transition: all var(--t-slow);
        position: relative;
        overflow: hidden;
      }

      .etab-card::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        background: var(--grad, linear-gradient(90deg, #2563EB, #059669));
      }

      .etab-card:hover { border-color: var(--glass-border); box-shadow: var(--shadow); transform: translateY(-2px); }

      .etab-type-icon {
        width: 48px; height: 48px;
        border-radius: var(--r-md);
        display: flex; align-items: center; justify-content: center;
        margin-bottom: var(--space-3);
      }

      .etab-name { font-size: 16px; font-weight: 800; margin-bottom: 4px; letter-spacing: -0.3px; }
      .etab-type { font-size: 12px; color: var(--text-3); font-weight: 500; margin-bottom: var(--space-3); }

      .etab-meta-row {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12.5px;
        color: var(--text-2);
        margin-bottom: 4px;
      }

      .etab-actions {
        display: flex;
        gap: var(--space-2);
        margin-top: var(--space-4);
        padding-top: var(--space-3);
        border-top: 1px solid var(--border);
      }

      #etab-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: var(--space-4);
      }

      .staff-avatar {
        width: 36px; height: 36px;
        border-radius: 50%;
        background: linear-gradient(135deg, #2563EB, #059669);
        display: flex; align-items: center; justify-content: center;
        font-size: 13px; font-weight: 700; color: white;
        flex-shrink: 0;
      }
    </style>
  `;
}

export async function mount() {
  // Tab switching
  document.querySelectorAll('.tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      document.getElementById('panel-etablissements').classList.toggle('hidden', tab !== 'etablissements');
      document.getElementById('panel-personnel').classList.toggle('hidden', tab !== 'personnel');
      document.getElementById('panel-statistiques').classList.toggle('hidden', tab !== 'statistiques');
      document.getElementById('panel-logs').classList.toggle('hidden', tab !== 'logs');
      if (tab === 'personnel') loadStaff();
    });
  });

  document.getElementById('btn-export-logs')?.addEventListener('click', () => {
    showToast.success('Logs exportés', 'Le journal d\'audit a été exporté au format CSV.');
  });

  document.getElementById('btn-add-etab')?.addEventListener('click', () => showEtabForm());
  document.getElementById('btn-add-staff')?.addEventListener('click', () => showStaffForm());
  document.getElementById('etab-search')?.addEventListener('input', (e) => filterEtabs(e.target.value));
  document.getElementById('staff-search')?.addEventListener('input', (e) => filterStaff(e.target.value));

  await loadEtablissements();
}

let etabData = [];
let staffData = [];

async function loadEtablissements() {
  try {
    const data = await adminApi.getEtablissements();
    etabData = data.etablissements || data || [];
    renderEtabs(etabData);
  } catch {
    etabData = getDemoEtabs();
    renderEtabs(etabData);
    showToast.info('Mode démo');
  }
}

function getDemoEtabs() {
  return [
    { id: 1, name: 'Hôpital Central de Yaoundé', type: 'hopital', address: 'Rue de Nachtigal, Yaoundé', phone: '+237 2 22 23 40 30', email: 'info@hcy.cm', staff_count: 45 },
    { id: 2, name: 'Clinique La Providence', type: 'clinique', address: 'Bastos, Yaoundé', phone: '+237 6 77 88 99 00', email: 'contact@providence.cm', staff_count: 18 },
    { id: 3, name: 'Pharmacie du Centre', type: 'pharmacie', address: 'Centre Commercial, Douala', phone: '+237 6 55 44 33 22', email: 'pharmacentre@gmail.com', staff_count: 5 },
    { id: 4, name: 'Centre Médical Bonaberi', type: 'centre', address: 'Bonaberi, Douala', phone: '+237 6 90 12 34 56', email: 'cmb@medecine.cm', staff_count: 12 },
  ];
}

function typeConfig(type) {
  const configs = {
    hopital: { icon: 'building', color: '#2563EB', bg: 'rgba(37,99,235,0.1)', grad: 'linear-gradient(90deg,#2563EB,#3B82F6)', label: 'Hôpital' },
    clinique: { icon: 'heart', color: '#059669', bg: 'rgba(5,150,105,0.1)', grad: 'linear-gradient(90deg,#059669,#10B981)', label: 'Clinique' },
    pharmacie: { icon: 'pill', color: '#7C3AED', bg: 'rgba(124,58,237,0.1)', grad: 'linear-gradient(90deg,#7C3AED,#8B5CF6)', label: 'Pharmacie' },
    centre: { icon: 'activity', color: '#D97706', bg: 'rgba(217,119,6,0.1)', grad: 'linear-gradient(90deg,#D97706,#F59E0B)', label: 'Centre médical' },
  };
  return configs[type] || configs.centre;
}

function renderEtabs(items) {
  const grid = document.getElementById('etab-grid');
  if (!grid) return;
  if (!items.length) { grid.innerHTML = emptyState('Aucun établissement', 'Ajoutez votre premier établissement', svgIcon('building', 28)); return; }

  grid.innerHTML = items.map(e => {
    const cfg = typeConfig(e.type);
    return `
      <div class="etab-card" style="--grad:${cfg.grad}">
        <div class="etab-type-icon" style="background:${cfg.bg};color:${cfg.color}">
          ${svgIcon(cfg.icon, 24)}
        </div>
        <div class="etab-name">${e.name}</div>
        <span class="badge badge-gray etab-type">${cfg.label}</span>
        ${e.address ? `<div class="etab-meta-row">${svgIcon('building', 13)} ${e.address}</div>` : ''}
        ${e.phone ? `<div class="etab-meta-row">${svgIcon('phone', 13)} ${e.phone}</div>` : ''}
        ${e.email ? `<div class="etab-meta-row" style="font-size:11.5px">${svgIcon('shield', 13)} ${e.email}</div>` : ''}
        ${e.staff_count ? `<div class="etab-meta-row">${svgIcon('users', 13)} ${e.staff_count} membres du personnel</div>` : ''}
        <div class="etab-actions">
          <button class="btn btn-ghost btn-sm flex-1">
            ${svgIcon('edit', 13)} Modifier
          </button>
          <button class="btn btn-ghost btn-sm flex-1" onclick="showEtabStaff(${e.id})">
            ${svgIcon('users', 13)} Personnel
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function filterEtabs(term) {
  const filtered = etabData.filter(e => e.name.toLowerCase().includes(term.toLowerCase()) || (e.address || '').toLowerCase().includes(term.toLowerCase()));
  renderEtabs(filtered);
}

async function loadStaff() {
  try {
    const data = await adminApi.getUsers();
    staffData = data.personnel || data || [];
    renderStaff(staffData);
  } catch {
    staffData = getDemoStaff();
    renderStaff(staffData);
  }
}

function getDemoStaff() {
  return [
    { id: 1, user_id: 5, nom: 'Kouam', prenom: 'Jean-Pierre', role: 'MEDECIN', specialty: 'Médecine générale', license_number: 'CM-MED-2018-0042', etablissement: 'Hôpital Central', status: 'active' },
    { id: 2, user_id: 7, nom: 'Mballa', prenom: 'Cécile', role: 'MEDECIN', specialty: 'Pédiatrie', license_number: 'CM-MED-2020-0117', etablissement: 'Clinique La Providence', status: 'active' },
    { id: 3, user_id: 12, nom: 'Nkono', prenom: 'Paul', role: 'INFIRMIER', specialty: 'Soins intensifs', license_number: 'CM-INF-2019-0088', etablissement: 'Hôpital Central', status: 'active' },
    { id: 4, user_id: 15, nom: 'Biya', prenom: 'Marie', role: 'PHARMACIEN', specialty: 'Pharmacie clinique', license_number: 'CM-PHA-2021-0033', etablissement: 'Pharmacie du Centre', status: 'inactive' },
  ];
}

function renderStaff(items) {
  const table = document.getElementById('staff-table');
  if (!table) return;
  if (!items.length) { table.innerHTML = emptyState('Aucun personnel', 'Aucun membre du personnel enregistré'); return; }

  const roleBadge = {
    MEDECIN: 'role-medecin', INFIRMIER: 'role-infirmier',
    PHARMACIEN: 'role-pharmacien', ADMIN: 'role-admin'
  };
  const roleLabel = { MEDECIN: 'Médecin', INFIRMIER: 'Infirmier', PHARMACIEN: 'Pharmacien', ADMIN: 'Admin' };

  table.innerHTML = `
    <div class="table-container">
      <table class="table">
        <thead>
          <tr>
            <th>Membre</th>
            <th>Rôle</th>
            <th>Spécialité</th>
            <th>N° Licence</th>
            <th>Établissement</th>
            <th>Statut</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(s => {
            const init = `${(s.prenom||'?')[0]}${(s.nom||'?')[0]}`.toUpperCase();
            return `
              <tr>
                <td>
                  <div class="flex items-center gap-3">
                    <div class="staff-avatar">${init}</div>
                    <div>
                      <div class="font-bold">${s.prenom} ${s.nom}</div>
                      <div class="text-sm text-muted">ID: ${s.user_id}</div>
                    </div>
                  </div>
                </td>
                <td><span class="badge ${roleBadge[s.role] || 'badge-gray'}">${roleLabel[s.role] || s.role}</span></td>
                <td>${s.specialty || '—'}</td>
                <td><span class="font-mono text-sm">${s.license_number || '—'}</span></td>
                <td>${s.etablissement || '—'}</td>
                <td>
                  <span class="badge ${s.status === 'active' ? 'badge-green' : 'badge-gray'}">
                    <span class="status-dot ${s.status === 'active' ? 'active' : 'inactive'}"></span>
                    ${s.status === 'active' ? 'Actif' : 'Inactif'}
                  </span>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function filterStaff(term) {
  const filtered = staffData.filter(s =>
    `${s.prenom} ${s.nom}`.toLowerCase().includes(term.toLowerCase()) ||
    (s.specialty || '').toLowerCase().includes(term.toLowerCase())
  );
  renderStaff(filtered);
}

function showEtabForm() {
  const fields = [
    { name: 'name', label: 'Nom de l\'établissement', required: true, placeholder: 'Hôpital Central...' },
    { name: 'type', label: 'Type', type: 'select', required: true, options: [
      { value: 'hopital', label: 'Hôpital' },
      { value: 'clinique', label: 'Clinique' },
      { value: 'pharmacie', label: 'Pharmacie' },
      { value: 'centre', label: 'Centre médical' },
    ]},
    { name: 'address', label: 'Adresse', placeholder: 'Rue, Quartier, Ville' },
    { name: 'phone', label: 'Téléphone', placeholder: '+237 6 ...' },
    { name: 'email', label: 'Email', type: 'email', placeholder: 'contact@etablissement.cm' },
  ];

  modal('Nouvel établissement',
    renderForm(fields),
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-primary" id="submit-etab">Enregistrer</button>`
  );

  document.getElementById('submit-etab')?.addEventListener('click', async () => {
    const data = getFormData(fields);
    if (!data.name) { showToast.warning('Nom requis'); return; }
    try {
      await adminApi.createEtablissement(data);
      closeModal();
      showToast.success('Établissement créé', data.name);
      await loadEtablissements();
    } catch (err) {
      showToast.error('Erreur', err.message);
    }
  });
}

function showStaffForm() {
  const fields = [
    { name: 'user_id', label: 'ID Compte utilisateur', type: 'number', required: true, placeholder: '42' },
    { name: 'etablissement_id', label: 'ID Établissement', type: 'number', placeholder: '1' },
    { name: 'specialty', label: 'Spécialité', placeholder: 'Médecine générale, Chirurgie...' },
    { name: 'license_number', label: 'Numéro de licence', placeholder: 'CM-MED-2024-XXXX' },
  ];

  modal('Lier un profil médical',
    renderForm(fields),
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-primary" id="submit-staff">Enregistrer</button>`
  );

  document.getElementById('submit-staff')?.addEventListener('click', async () => {
    const data = getFormData(fields);
    if (!data.user_id) { showToast.warning('ID utilisateur requis'); return; }
    try {
      await adminApi.createUser(data);
      closeModal();
      showToast.success('Profil lié', 'Compte utilisateur associé au personnel médical');
      await loadStaff();
    } catch (err) {
      showToast.error('Erreur', err.message);
    }
  });
}

window.showEtabStaff = function(id) {
  showToast.info('Établissement #' + id, 'Vue du personnel de cet établissement');
};
