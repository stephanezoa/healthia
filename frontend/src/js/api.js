// ─── API Layer — Medicare Frontend ───
const BASE = 'http://localhost:5001/api/v1';

// Token management
const token = {
  get: () => localStorage.getItem('access_token'),
  set: (t) => localStorage.setItem('access_token', t),
  getRefresh: () => localStorage.getItem('refresh_token'),
  setRefresh: (t) => localStorage.setItem('refresh_token', t),
  clear: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('medicare_user');
  }
};

// Core fetch with auto JWT refresh
async function apiFetch(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const t = token.get();
  if (t) headers['Authorization'] = `Bearer ${t}`;

  let resp = await fetch(`${BASE}${path}`, { ...options, headers });

  // Token expired → try refresh
  if (resp.status === 401 && token.getRefresh()) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      headers['Authorization'] = `Bearer ${token.get()}`;
      resp = await fetch(`${BASE}${path}`, { ...options, headers });
    } else {
      token.clear();
      window.location.hash = '#/login';
      throw new Error('Session expirée. Veuillez vous reconnecter.');
    }
  }

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: `Erreur ${resp.status}` }));
    throw new Error(err.error || err.message || `Erreur ${resp.status}`);
  }

  if (resp.status === 204) return null;
  return resp.json();
}

async function tryRefresh() {
  try {
    const resp = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token.getRefresh()}`
      }
    });
    if (!resp.ok) return false;
    const data = await resp.json();
    if (data.access_token) { token.set(data.access_token); return true; }
    return false;
  } catch { return false; }
}

// ─── AUTH ───
export const auth = {
  login: (email, password) =>
    apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (data) =>
    apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  loginNfc: (uid_nfc) =>
    apiFetch('/auth/nfc', { method: 'POST', body: JSON.stringify({ uid_nfc }) }),
  loginQr: (qr_token) =>
    apiFetch('/auth/qr', { method: 'POST', body: JSON.stringify({ qr_token }) }),
  logout: () =>
    apiFetch('/auth/logout', { method: 'POST' }),
  me: () =>
    apiFetch('/auth/me'),
  updateProfile: (data) =>
    apiFetch('/auth/me', { method: 'PUT', body: JSON.stringify(data) }),
  changePassword: (ancien_password, nouveau_password, confirmation) =>
    apiFetch('/auth/password', { method: 'PUT', body: JSON.stringify({ ancien_password, nouveau_password, confirmation }) }),
  getDashboard: () =>
    apiFetch('/auth/me/dashboard'),
};

// ─── DME ───
export const dme = {
  getDossier: (patientId) => apiFetch(`/dme/${patientId}`),
  searchPatients: (query) => apiFetch(`/dme/search?q=${encodeURIComponent(query)}`),
  createPatient: (data) =>
    apiFetch('/dme/patient', { method: 'POST', body: JSON.stringify(data) }),
  enregistrerAdmission: (data) =>
    apiFetch('/dme/admission', { method: 'POST', body: JSON.stringify(data) }),
  updateProfil: (patientId, data) =>
    apiFetch(`/dme/${patientId}/profil`, { method: 'PUT', body: JSON.stringify(data) }),
  addConsultation: (patientId, data) =>
    apiFetch(`/dme/${patientId}/consultation`, { method: 'POST', body: JSON.stringify(data) }),
  getConsultations: (patientId) => apiFetch(`/dme/${patientId}/consultations`),
  addOrdonnance: (patientId, data) =>
    apiFetch(`/dme/${patientId}/ordonnance`, { method: 'POST', body: JSON.stringify(data) }),
  addPrescription: (patientId, data) =>
    apiFetch(`/dme/${patientId}/prescription`, { method: 'POST', body: JSON.stringify(data) }),
  addExamen: (patientId, data) =>
    apiFetch(`/dme/${patientId}/examen`, { method: 'POST', body: JSON.stringify(data) }),
  getVaccins: (patientId) => apiFetch(`/dme/${patientId}/vaccins`),
  addConstantes: (patientId, data) =>
    apiFetch(`/dme/${patientId}/constantes`, { method: 'POST', body: JSON.stringify(data) }),
  transfertDossier: (patientId, data) =>
    apiFetch(`/dme/${patientId}/transfert`, { method: 'POST', body: JSON.stringify(data) }),
  getTraitements: (patientId) => apiFetch(`/dme/${patientId}/traitements`),
};

// ─── RDV ───
export const rdv = {
  create: (data) =>
    apiFetch('/rdv/create', { method: 'POST', body: JSON.stringify(data) }),
  getPatient: (patientId) => apiFetch(`/rdv/patient/${patientId}`),
  getMedecin: (medecinId) => apiFetch(`/rdv/medecin/${medecinId}`),
  annuler: (rdvId) =>
    apiFetch(`/rdv/${rdvId}/annuler`, { method: 'PUT' }),
  confirmer: (rdvId) =>
    apiFetch(`/rdv/${rdvId}/confirmer`, { method: 'PUT' }),
};

// ─── CARTE ───
export const carte = {
  create: (data) =>
    apiFetch('/carte/create', { method: 'POST', body: JSON.stringify(data) }),
  scan: (uid_nfc) => apiFetch(`/carte/scan/${uid_nfc}`),
  update: (carteId, data) =>
    apiFetch(`/carte/update/${carteId}`, { method: 'PUT', body: JSON.stringify(data) }),
  getQr: (patientId) => apiFetch(`/carte/qr/${patientId}`),
  revoke: (carteId, motif) =>
    apiFetch(`/carte/revoke/${carteId}`, { method: 'DELETE', body: JSON.stringify({ motif }) }),
};

// ─── IA ───
export const ia = {
  checkInteractions: (drugs) =>
    apiFetch('/ia/interactions', { method: 'POST', body: JSON.stringify({ drugs }) }),
  getAlertes: (patientId) => apiFetch(`/ia/alertes/${patientId}`),
  aideDiagnostic: (symptoms) =>
    apiFetch('/ia/aide-diagnostic', { method: 'POST', body: JSON.stringify({ symptoms }) }),
  analyseConstantes: (patientId) => apiFetch(`/ia/constantes/${patientId}`),
  resumeDossier: (patientId) =>
    apiFetch('/ia/resume-dossier', { method: 'POST', body: JSON.stringify({ patient_id: patientId }) }),
};

// ─── PHARMACIE ───
export const pharmacie = {
  getStock: () => apiFetch('/pharmacie/stock'),
  updateStock: (data) =>
    apiFetch('/pharmacie/stock', { method: 'POST', body: JSON.stringify(data) }),
  validerPrescription: (prescriptionId) =>
    apiFetch(`/pharmacie/valider/${prescriptionId}`),
  dispenser: (prescription_id) =>
    apiFetch('/pharmacie/dispenser', { method: 'POST', body: JSON.stringify({ prescription_id }) }),
};

// ─── PAIEMENT ───
export const paiement = {
  initier: (data) =>
    apiFetch('/paiement/initier', { method: 'POST', body: JSON.stringify(data) }),
  getFacture: (factureId) => apiFetch(`/paiement/facture/${factureId}`),
  getHistorique: (patientId) => apiFetch(`/paiement/historique/${patientId}`),
};

// ─── ADMIN ───
export const admin = {
  createEtablissement: (data) =>
    apiFetch('/admin/etablissements', { method: 'POST', body: JSON.stringify(data) }),
  getEtablissements: () => apiFetch('/admin/etablissements'),
  createUser: (data) =>
    apiFetch('/admin/users', { method: 'POST', body: JSON.stringify(data) }),
  getUsers: () => apiFetch('/admin/users'),
  getStats: () => apiFetch('/admin/stats'),
  getLogs: (page = 1) => apiFetch(`/admin/logs?page=${page}`),
  suspendUser: (userId) => apiFetch(`/admin/users/${userId}/suspend`, { method: 'PUT' }),
  activateUser: (userId) => apiFetch(`/admin/users/${userId}/activate`, { method: 'PUT' }),
};

// ─── NOTIFICATIONS ───
export const notifApi = {
  getAll: () => apiFetch('/notifications/'),
};

export { token };
