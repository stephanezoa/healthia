// ─── Page Patients — Médecin, Infirmier, Admin ───
import { dme as dmeApi, auth as authApi } from '../js/api.js';
import { authState } from '../js/auth.js';
import { fmt, svgIcon } from '../js/utils.js';
import { showToast } from '../js/toast.js';

const DEMO_PATIENTS = [
  { id: 'P-2024-001', prenom: 'Paul', nom: 'LEMBA', ddn: '1975-03-15', sexe: 'M', groupe_sanguin: 'O+', telephone: '+237 690 112 233', email: 'paul.lemba@gmail.com', statut: 'ACTIF', derniere_visite: '2026-06-25', medecin: 'Dr. Kouam', antecedents: 2 },
  { id: 'P-2024-002', prenom: 'Marie', nom: 'ABENA', ddn: '1988-07-20', sexe: 'F', groupe_sanguin: 'A+', telephone: '+237 677 334 556', email: 'marie.abena@yahoo.fr', statut: 'ACTIF', derniere_visite: '2026-06-27', medecin: 'Dr. Ndoumbe', antecedents: 1 },
  { id: 'P-2024-003', prenom: 'Ibrahim', nom: 'NJOYA', ddn: '1963-11-08', sexe: 'M', groupe_sanguin: 'B-', telephone: '+237 696 003 412', email: 'i.njoya@hotmail.com', statut: 'HOSPITALISE', derniere_visite: '2026-06-28', medecin: 'Dr. Kouam', antecedents: 4 },
  { id: 'P-2024-004', prenom: 'Fatima', nom: 'MOUSSA', ddn: '1995-02-14', sexe: 'F', groupe_sanguin: 'AB+', telephone: '+237 655 778 891', email: 'f.moussa@gmail.com', statut: 'ACTIF', derniere_visite: '2026-06-20', medecin: 'Dr. Ndoumbe', antecedents: 0 },
  { id: 'P-2024-005', prenom: 'Jean-Pierre', nom: 'ATEBA NKOLO', ddn: '1958-09-30', sexe: 'M', groupe_sanguin: 'O-', telephone: '+237 699 445 221', email: 'jp.ateba@gmail.com', statut: 'SUIVI', derniere_visite: '2026-06-15', medecin: 'Dr. Kouam', antecedents: 5 },
  { id: 'P-2024-006', prenom: 'Lucie', nom: 'BIYONG', ddn: '2001-06-12', sexe: 'F', groupe_sanguin: 'A-', telephone: '+237 676 112 334', email: 'lucie.b@gmail.com', statut: 'ACTIF', derniere_visite: '2026-06-22', medecin: 'Dr. Fongue', antecedents: 0 },
  { id: 'P-2024-007', prenom: 'Charles', nom: 'MBARGA', ddn: '1970-04-18', sexe: 'M', groupe_sanguin: 'B+', telephone: '+237 691 556 772', email: 'c.mbarga@orange.cm', statut: 'HOSPITALISE', derniere_visite: '2026-06-28', medecin: 'Dr. Fongue', antecedents: 3 },
  { id: 'P-2024-008', prenom: 'Aminatou', nom: 'SAIDOU', ddn: '1983-12-25', sexe: 'F', groupe_sanguin: 'O+', telephone: '+237 654 889 003', email: 'aminatou.s@yahoo.fr', statut: 'SUIVI', derniere_visite: '2026-05-30', medecin: 'Dr. Ndoumbe', antecedents: 2 },
];

let allPatients = [...DEMO_PATIENTS];
let filteredPatients = [...DEMO_PATIENTS];
let currentFilter = 'ALL';
let searchQuery = '';

export function render() {
  const role = authState.getRole()?.toUpperCase();
  const canAdmit = ['INFIRMIER', 'ADMIN', 'SUPER_ADMIN'].includes(role);
  const canRegister = ['INFIRMIER', 'ADMIN', 'SUPER_ADMIN', 'MEDECIN'].includes(role);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${svgIcon('users', 22)} Gestion des Patients</h1>
        <p class="page-subtitle">Recherche, enregistrement et suivi des dossiers patients</p>
      </div>
      <div class="flex gap-3">
        ${canRegister ? `
          <button class="btn btn-secondary" id="btn-admission">
            ${svgIcon('calendar', 14)} Nouvelle admission
          </button>
          <button class="btn btn-primary" id="btn-new-patient">
            ${svgIcon('plus', 14)} Nouveau patient
          </button>
        ` : ''}
      </div>
    </div>

    <!-- Stats row -->
    <div class="grid-4 mb-6" id="patient-stats">
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(37,99,235,0.15);color:#60A5FA">${svgIcon('users', 22)}</div>
        <div class="stat-value" id="stat-total">${DEMO_PATIENTS.length}</div>
        <div class="stat-label">Total patients</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(220,38,38,0.15);color:#FCA5A5">${svgIcon('heart', 22)}</div>
        <div class="stat-value">${DEMO_PATIENTS.filter(p => p.statut === 'HOSPITALISE').length}</div>
        <div class="stat-label">Hospitalisés</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(5,150,105,0.15);color:#34D399">${svgIcon('check', 22)}</div>
        <div class="stat-value">${DEMO_PATIENTS.filter(p => p.statut === 'ACTIF').length}</div>
        <div class="stat-label">Actifs</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(234,179,8,0.15);color:#FCD34D">${svgIcon('activity', 22)}</div>
        <div class="stat-value">${DEMO_PATIENTS.filter(p => p.statut === 'SUIVI').length}</div>
        <div class="stat-label">En suivi</div>
      </div>
    </div>

    <!-- Search & Filter bar -->
    <div class="card mb-5">
      <div style="display:flex;gap:var(--space-3);flex-wrap:wrap;align-items:center">
        <div class="input-group" style="flex:1;min-width:280px">
          ${svgIcon('folder', 16, 'input-icon')}
          <input type="text" class="form-control" id="patient-search"
            placeholder="Rechercher par nom, prénom, ID, médecin..." />
        </div>
        <div class="flex gap-2">
          <button class="btn-chip active" data-filter="ALL" id="filter-ALL">Tous</button>
          <button class="btn-chip" data-filter="ACTIF" id="filter-ACTIF">Actifs</button>
          <button class="btn-chip" data-filter="HOSPITALISE" id="filter-HOSPITALISE">Hospitalisés</button>
          <button class="btn-chip" data-filter="SUIVI" id="filter-SUIVI">Suivi</button>
        </div>
        <select class="form-control" id="sort-patients" style="width:auto;padding:8px 12px">
          <option value="nom">Trier : Nom</option>
          <option value="date">Trier : Dernière visite</option>
          <option value="id">Trier : ID</option>
        </select>
      </div>
    </div>

    <!-- Patients table -->
    <div class="card" id="patients-table-card">
      <div class="card-header">
        <div class="card-title">${svgIcon('users', 16)} Liste des patients</div>
        <span class="badge badge-gray" id="patient-count">${DEMO_PATIENTS.length} patients</span>
      </div>
      <div class="table-responsive">
        <table class="data-table" id="patients-table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>ID</th>
              <th>Groupe sanguin</th>
              <th>Médecin référent</th>
              <th>Dernière visite</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="patients-tbody">
            ${renderPatientRows(DEMO_PATIENTS)}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal: Nouveau Patient -->
    <div id="new-patient-modal" class="inline-modal hidden">
      <div class="inline-modal-content card">
        <div class="card-header">
          <div class="card-title">${svgIcon('users', 16)} Enregistrer un nouveau patient</div>
          <button class="icon-btn" id="close-new-patient">✕</button>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Prénom *</label>
            <input type="text" class="form-control" id="np-prenom" placeholder="Prénom du patient" />
          </div>
          <div class="form-group">
            <label class="form-label">Nom *</label>
            <input type="text" class="form-control" id="np-nom" placeholder="NOM en majuscules" />
          </div>
          <div class="form-group">
            <label class="form-label">Date de naissance *</label>
            <input type="date" class="form-control" id="np-ddn" />
          </div>
          <div class="form-group">
            <label class="form-label">Sexe *</label>
            <select class="form-control" id="np-sexe">
              <option value="M">Masculin</option>
              <option value="F">Féminin</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Téléphone</label>
            <input type="tel" class="form-control" id="np-tel" placeholder="+237 6XX XXX XXX" />
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" class="form-control" id="np-email" placeholder="email@exemple.cm" />
          </div>
          <div class="form-group">
            <label class="form-label">Groupe sanguin *</label>
            <select class="form-control" id="np-blood">
              ${['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(g => `<option value="${g}">${g}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Adresse</label>
            <input type="text" class="form-control" id="np-adresse" placeholder="Quartier, Ville" />
          </div>
        </div>
        <div class="form-group mt-3">
          <label class="form-label">Allergies connues</label>
          <input type="text" class="form-control" id="np-allergies" placeholder="Ex: Pénicilline, Aspirine (séparées par des virgules)" />
        </div>
        <div class="form-group mt-3">
          <label class="form-label">Contact d'urgence</label>
          <input type="text" class="form-control" id="np-urgence" placeholder="Nom + Téléphone" />
        </div>
        <div class="flex gap-3 mt-5">
          <button class="btn btn-ghost flex-1" id="cancel-new-patient">Annuler</button>
          <button class="btn btn-primary flex-1" id="submit-new-patient">
            ${svgIcon('check', 14)} Créer le dossier patient
          </button>
        </div>
      </div>
    </div>

    <!-- Modal: Admission -->
    <div id="admission-modal" class="inline-modal hidden">
      <div class="inline-modal-content card" style="max-width:480px">
        <div class="card-header">
          <div class="card-title">${svgIcon('calendar', 16)} Enregistrement d'admission</div>
          <button class="icon-btn" id="close-admission">✕</button>
        </div>
        <div class="form-group">
          <label class="form-label">Recherche patient</label>
          <div class="input-group">
            ${svgIcon('folder', 16, 'input-icon')}
            <input type="text" class="form-control" id="adm-search" placeholder="Nom ou ID du patient..." />
          </div>
        </div>
        <div id="adm-patient-found" class="hidden" style="padding:12px;background:var(--bg-3);border-radius:var(--r);margin:var(--space-3) 0;display:flex;align-items:center;gap:12px">
          <div class="avatar" id="adm-patient-avatar" style="width:36px;height:36px;font-size:14px;background:linear-gradient(135deg,#2563EB,#059669)">?</div>
          <div>
            <div style="font-weight:700;font-size:13px" id="adm-patient-name">—</div>
            <div style="font-size:11.5px;color:var(--text-3)" id="adm-patient-id">—</div>
          </div>
        </div>
        <div class="form-group mt-3">
          <label class="form-label">Motif d'admission *</label>
          <textarea class="form-control" id="adm-motif" rows="3" placeholder="Symptômes, raison de l'hospitalisation..."></textarea>
        </div>
        <div class="form-group mt-3">
          <label class="form-label">Service d'admission</label>
          <select class="form-control" id="adm-service">
            <option>Urgences</option>
            <option>Médecine interne</option>
            <option>Chirurgie</option>
            <option>Pédiatrie</option>
            <option>Maternité</option>
            <option>Cardiologie</option>
          </select>
        </div>
        <div class="form-group mt-3">
          <label class="form-label">Médecin responsable</label>
          <select class="form-control" id="adm-medecin">
            <option>Dr. Kouam Jean</option>
            <option>Dr. Ndoumbe Marie</option>
            <option>Dr. Fongue Paul</option>
          </select>
        </div>
        <div class="flex gap-3 mt-5">
          <button class="btn btn-ghost flex-1" id="cancel-admission">Annuler</button>
          <button class="btn btn-primary flex-1" id="submit-admission">
            ${svgIcon('check', 14)} Enregistrer l'admission
          </button>
        </div>
      </div>
    </div>

    <style>
      .data-table { width: 100%; border-collapse: collapse; }
      .data-table th {
        text-align: left; padding: 10px 14px;
        font-size: 11px; font-weight: 700;
        text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-3);
        border-bottom: 1px solid var(--border);
        white-space: nowrap;
      }
      .data-table td {
        padding: 12px 14px;
        border-bottom: 1px solid var(--border);
        font-size: 13.5px;
      }
      .data-table tbody tr:hover { background: var(--surface-hover); }
      .data-table tbody tr:last-child td { border-bottom: none; }

      .patient-cell { display: flex; align-items: center; gap: 10px; }
      .patient-mini-avatar {
        width: 32px; height: 32px; border-radius: 50%;
        background: linear-gradient(135deg, #2563EB, #059669);
        display: flex; align-items: center; justify-content: center;
        font-size: 11px; font-weight: 800; color: white;
        flex-shrink: 0;
      }

      .status-badge {
        padding: 3px 10px; border-radius: 20px;
        font-size: 11px; font-weight: 700;
        display: inline-block; white-space: nowrap;
      }
      .status-ACTIF { background: rgba(5,150,105,0.15); color: #34D399; }
      .status-HOSPITALISE { background: rgba(220,38,38,0.15); color: #FCA5A5; }
      .status-SUIVI { background: rgba(234,179,8,0.15); color: #FCD34D; }

      .inline-modal {
        position: fixed; inset: 0;
        background: rgba(0,0,0,0.6);
        display: flex; align-items: center; justify-content: center;
        z-index: 200;
        backdrop-filter: blur(4px);
        padding: var(--space-4);
        animation: fadeIn 200ms ease;
      }
      .inline-modal.hidden { display: none; }
      .inline-modal-content { max-width: 640px; width: 100%; max-height: 90vh; overflow-y: auto; }

      .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); }

      @media (max-width: 640px) {
        .form-grid-2 { grid-template-columns: 1fr; }
        .data-table { font-size: 12px; }
        .data-table th:nth-child(n+4), .data-table td:nth-child(n+4) { display: none; }
      }
    </style>
  `;
}

function renderPatientRows(patients) {
  if (patients.length === 0) {
    return `<tr><td colspan="7" style="text-align:center;padding:var(--space-8);color:var(--text-3)">
      Aucun patient trouvé
    </td></tr>`;
  }

  return patients.map(p => {
    const initials = `${p.prenom[0]}${p.nom[0]}`;
    const age = getAge(p.ddn);
    return `
      <tr data-patient-id="${p.id}">
        <td>
          <div class="patient-cell">
            <div class="patient-mini-avatar">${initials}</div>
            <div>
              <div style="font-weight:700">${p.prenom} ${p.nom}</div>
              <div style="font-size:11.5px;color:var(--text-3)">${age} ans · ${p.sexe === 'M' ? 'Homme' : 'Femme'}</div>
            </div>
          </div>
        </td>
        <td><span class="font-mono" style="font-size:12px">${p.id}</span></td>
        <td>
          <span class="badge" style="background:rgba(220,38,38,0.15);color:#FCA5A5;font-weight:800">${p.groupe_sanguin}</span>
        </td>
        <td><span style="font-size:12.5px">${p.medecin}</span></td>
        <td><span style="font-size:12.5px;color:var(--text-3)">${fmt.date(p.derniere_visite)}</span></td>
        <td><span class="status-badge status-${p.statut}">${p.statut}</span></td>
        <td>
          <div class="flex gap-2">
            <button class="btn-chip" onclick="viewPatientDME('${p.id}')" title="Voir DME">
              ${svgIcon('folder', 13)} DME
            </button>
            <button class="btn-chip" onclick="viewPatientUrgence('${p.id}')" title="Données urgence" style="color:var(--danger)">
              ${svgIcon('alert_triangle', 13)}
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function getAge(ddn) {
  if (!ddn) return '?';
  return Math.floor((Date.now() - new Date(ddn)) / (365.25 * 24 * 60 * 60 * 1000));
}

export async function mount() {
  // Load from API, fallback to demo data
  try {
    const data = await dmeApi.getDossier('all');
    if (data?.patients) {
      allPatients = data.patients;
      filteredPatients = [...allPatients];
      renderTable();
    }
  } catch { /* use demo data */ }

  // Search
  document.getElementById('patient-search')?.addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    applyFilters();
  });

  // Filter buttons
  document.querySelectorAll('[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      applyFilters();
    });
  });

  // Sort
  document.getElementById('sort-patients')?.addEventListener('change', (e) => {
    applyFilters(e.target.value);
  });

  // New patient button
  document.getElementById('btn-new-patient')?.addEventListener('click', () => {
    document.getElementById('new-patient-modal')?.classList.remove('hidden');
  });
  document.getElementById('close-new-patient')?.addEventListener('click', () => {
    document.getElementById('new-patient-modal')?.classList.add('hidden');
  });
  document.getElementById('cancel-new-patient')?.addEventListener('click', () => {
    document.getElementById('new-patient-modal')?.classList.add('hidden');
  });
  document.getElementById('submit-new-patient')?.addEventListener('click', submitNewPatient);

  // Admission button
  document.getElementById('btn-admission')?.addEventListener('click', () => {
    document.getElementById('admission-modal')?.classList.remove('hidden');
  });
  document.getElementById('close-admission')?.addEventListener('click', () => {
    document.getElementById('admission-modal')?.classList.add('hidden');
  });
  document.getElementById('cancel-admission')?.addEventListener('click', () => {
    document.getElementById('admission-modal')?.classList.add('hidden');
  });
  document.getElementById('submit-admission')?.addEventListener('click', submitAdmission);

  // Admission patient search
  document.getElementById('adm-search')?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    const found = allPatients.find(p =>
      `${p.prenom} ${p.nom}`.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)
    );
    const panel = document.getElementById('adm-patient-found');
    if (found && q.length > 1) {
      panel?.classList.remove('hidden');
      const initials = `${found.prenom[0]}${found.nom[0]}`;
      document.getElementById('adm-patient-avatar').textContent = initials;
      document.getElementById('adm-patient-name').textContent = `${found.prenom} ${found.nom}`;
      document.getElementById('adm-patient-id').textContent = `${found.id} · ${found.groupe_sanguin}`;
    } else {
      panel?.classList.add('hidden');
    }
  });

  // Global functions for row actions
  window.viewPatientDME = (id) => {
    window.location.hash = `#/dme`;
    showToast.info('Navigation', `Ouverture du DME — ${id}`);
  };
  window.viewPatientUrgence = (id) => {
    window.location.hash = '#/urgence';
  };
}

function applyFilters(sort = 'nom') {
  filteredPatients = allPatients.filter(p => {
    const matchStatus = currentFilter === 'ALL' || p.statut === currentFilter;
    const matchSearch = !searchQuery ||
      `${p.prenom} ${p.nom}`.toLowerCase().includes(searchQuery) ||
      p.id.toLowerCase().includes(searchQuery) ||
      p.medecin.toLowerCase().includes(searchQuery);
    return matchStatus && matchSearch;
  });

  if (sort === 'date') {
    filteredPatients.sort((a, b) => new Date(b.derniere_visite) - new Date(a.derniere_visite));
  } else if (sort === 'id') {
    filteredPatients.sort((a, b) => a.id.localeCompare(b.id));
  } else {
    filteredPatients.sort((a, b) => a.nom.localeCompare(b.nom));
  }

  renderTable();
}

function renderTable() {
  const tbody = document.getElementById('patients-tbody');
  const count = document.getElementById('patient-count');
  if (tbody) tbody.innerHTML = renderPatientRows(filteredPatients);
  if (count) count.textContent = `${filteredPatients.length} patient${filteredPatients.length > 1 ? 's' : ''}`;
}

async function submitNewPatient() {
  const prenom = document.getElementById('np-prenom').value.trim();
  const nom = document.getElementById('np-nom').value.trim();
  const ddn = document.getElementById('np-ddn').value;

  if (!prenom || !nom || !ddn) {
    showToast.warning('Champs requis', 'Prénom, nom et date de naissance sont obligatoires');
    return;
  }

  const newPatient = {
    id: `P-2024-${String(allPatients.length + 1).padStart(3, '0')}`,
    prenom, nom,
    ddn,
    sexe: document.getElementById('np-sexe').value,
    groupe_sanguin: document.getElementById('np-blood').value,
    telephone: document.getElementById('np-tel').value,
    email: document.getElementById('np-email').value,
    statut: 'ACTIF',
    derniere_visite: new Date().toISOString().split('T')[0],
    medecin: 'Dr. Kouam',
    antecedents: 0,
  };

  try {
    await dmeApi.addConsultation('new', { patient: newPatient });
  } catch { /* demo fallback */ }

  allPatients.unshift(newPatient);
  filteredPatients = [...allPatients];
  renderTable();
  document.getElementById('stat-total').textContent = allPatients.length;
  document.getElementById('new-patient-modal').classList.add('hidden');
  showToast.success('Patient enregistré !', `Dossier créé pour ${prenom} ${nom} — ${newPatient.id}`);
}

async function submitAdmission() {
  const motif = document.getElementById('adm-motif').value.trim();
  if (!motif) { showToast.warning('Motif d\'admission requis'); return; }

  showToast.success('Admission enregistrée !', `Patient admis en ${document.getElementById('adm-service').value}`);
  document.getElementById('admission-modal').classList.add('hidden');
}
