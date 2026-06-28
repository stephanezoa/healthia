// ─── Carte NFC Page ───
import { carte as carteApi } from '../js/api.js';
import { authState } from '../js/auth.js';
import { fmt, svgIcon, emptyState, modal, closeModal, renderForm, getFormData } from '../js/utils.js';
import { showToast } from '../js/toast.js';

export function render() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${svgIcon('nfc', 22)} Cartes Médicales NFC</h1>
        <p class="page-subtitle">Gestion des cartes NFC et QR codes patients</p>
      </div>
      ${authState.isAdmin() ? `
        <button class="btn btn-primary" id="btn-create-carte">
          ${svgIcon('plus', 15)} Nouvelle carte
        </button>
      ` : ''}
    </div>

    <!-- Main grid -->
    <div class="grid-2 stagger">

      <!-- NFC Scanner -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${svgIcon('nfc', 16)} Scan NFC</div>
            <div class="card-subtitle">Lire une carte médicale</div>
          </div>
        </div>

        <div class="nfc-scan-zone" id="nfc-zone">
          <div class="nfc-anim-ring">
            <div class="nfc-center">${svgIcon('nfc', 32)}</div>
          </div>
          <p style="font-size:13px;color:var(--text-2);text-align:center">Approchez la carte ou saisissez l'UID</p>
        </div>

        <div class="form-group mt-4">
          <label class="form-label">UID de la carte NFC</label>
          <div class="input-group">
            ${svgIcon('nfc', 16, 'input-icon')}
            <input type="text" class="form-control font-mono" id="scan-uid" placeholder="04:AB:CD:EF:12" />
          </div>
          <div class="form-hint">Format hexadécimal séparé par :</div>
        </div>
        <button class="btn btn-primary btn-full mt-3" id="btn-scan">
          ${svgIcon('search', 15)} Scanner la carte
        </button>

        <!-- Scan result -->
        <div id="scan-result" class="mt-4 hidden"></div>
      </div>

      <!-- QR Code Generator -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${svgIcon('qr_code', 16)} QR Code secours</div>
            <div class="card-subtitle">Générer un QR de secours patient</div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">ID Patient</label>
          <div class="input-group">
            ${svgIcon('users', 16, 'input-icon')}
            <input type="number" class="form-control" id="qr-patient-id" placeholder="42" />
          </div>
        </div>
        <button class="btn btn-secondary btn-full mt-3" id="btn-gen-qr">
          ${svgIcon('qr_code', 15)} Générer le QR Code
        </button>

        <div id="qr-result" class="mt-4 hidden">
          <div class="qr-container">
            <img id="qr-img" src="" alt="QR Code" />
            <p style="font-size:12px;color:#666;text-align:center">Code QR de secours</p>
            <a id="qr-download" download="qr-secours.png" class="btn btn-secondary btn-sm" style="text-decoration:none">
              ${svgIcon('download', 13)} Télécharger
            </a>
          </div>
        </div>
      </div>

    </div>

    <!-- Admin: Carte management table -->
    ${authState.isAdmin() || authState.isMedecin() ? `
      <div class="card mt-6">
        <div class="card-header">
          <div class="card-title">Gestion des cartes</div>
          <div class="search-bar" style="width:240px">
            ${svgIcon('search', 16, 'input-icon')}
            <input type="text" placeholder="Rechercher..." id="carte-search" />
          </div>
        </div>
        <div id="cartes-table">
          <div class="skeleton" style="height:200px;border-radius:10px"></div>
        </div>
      </div>
    ` : ''}

    <style>
      .nfc-scan-zone {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--space-4);
        padding: var(--space-6) 0;
      }

      .nfc-anim-ring {
        width: 120px; height: 120px;
        border-radius: 50%;
        border: 2px solid var(--brand-blue);
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        animation: nfcIdle 3s ease-in-out infinite;
      }

      .nfc-anim-ring::before, .nfc-anim-ring::after {
        content: '';
        position: absolute;
        inset: -10px;
        border-radius: 50%;
        border: 1px solid rgba(37,99,235,0.3);
        animation: nfcExpand 3s ease-out infinite;
      }

      .nfc-anim-ring::after { inset: -20px; animation-delay: 0.5s; }

      @keyframes nfcIdle {
        0%, 100% { box-shadow: 0 0 0 0 var(--brand-blue-glow); border-color: var(--brand-blue); }
        50% { box-shadow: 0 0 20px 8px var(--brand-blue-glow); border-color: var(--brand-blue-light); }
      }

      @keyframes nfcExpand {
        0% { transform: scale(1); opacity: 0.6; }
        100% { transform: scale(1.3); opacity: 0; }
      }

      .nfc-center {
        width: 80px; height: 80px;
        border-radius: 50%;
        background: var(--brand-blue-glow);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--brand-blue-light);
      }

      .scan-result-card {
        background: var(--bg-3);
        border: 1px solid var(--success-border);
        border-radius: var(--r-md);
        padding: var(--space-4);
      }

      .scan-patient-header {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        margin-bottom: var(--space-3);
      }

      .scan-avatar {
        width: 48px; height: 48px;
        border-radius: var(--r-full);
        background: linear-gradient(135deg, #2563EB, #059669);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        font-weight: 800;
        color: white;
      }
    </style>
  `;
}

export async function mount() {
  // NFC Scan
  document.getElementById('btn-scan')?.addEventListener('click', () => scanNfc());

  // QR Generate
  document.getElementById('btn-gen-qr')?.addEventListener('click', () => generateQr());

  // Create carte
  document.getElementById('btn-create-carte')?.addEventListener('click', () => showCreateForm());

  // Load existing cartes (demo)
  loadCartesTable();

  // Search
  document.getElementById('carte-search')?.addEventListener('input', (e) => {
    filterCartes(e.target.value);
  });
}

async function scanNfc() {
  const uid = document.getElementById('scan-uid').value.trim();
  if (!uid) { showToast.warning('UID requis', 'Saisissez l\'UID de la carte NFC'); return; }

  const resultDiv = document.getElementById('scan-result');
  resultDiv.innerHTML = `<div class="flex items-center gap-2" style="color:var(--text-3)"><div class="spinner"></div> Lecture en cours...</div>`;
  resultDiv.classList.remove('hidden');

  try {
    const data = await carteApi.scan(uid);
    renderScanResult(resultDiv, data);
  } catch {
    // Demo
    renderScanResult(resultDiv, getDemoScanResult(uid));
    showToast.info('Mode démo', 'Résultat simulé');
  }
}

function getDemoScanResult(uid) {
  return {
    patient: { id: 42, prenom: 'Fatou', nom: 'Diallo', date_naissance: '1990-07-22', groupe_sanguin: 'O+', telephone: '+237 6 77 88 99 00' },
    carte: { uid_nfc: uid, statut: 'active', expire_le: '2028-06-01' },
    allergies: 'Pénicilline',
    antecedents: 'Asthme léger',
  };
}

function renderScanResult(el, data) {
  const p = data.patient;
  const c = data.carte;
  const init = `${(p?.prenom||'?')[0]}${(p?.nom||'?')[0]}`.toUpperCase();

  el.innerHTML = `
    <div class="scan-result-card">
      <div class="scan-patient-header">
        <div class="scan-avatar">${init}</div>
        <div>
          <div style="font-size:15px;font-weight:700">${p?.prenom} ${p?.nom}</div>
          <div class="flex gap-2 mt-1">
            <span class="badge badge-blue">${p?.groupe_sanguin || '—'}</span>
            <span class="badge ${c?.statut === 'active' ? 'badge-green' : 'badge-red'}">${c?.statut}</span>
          </div>
        </div>
      </div>
      <div class="vital-row"><span class="vital-label">Date de naissance</span><span>${fmt.date(p?.date_naissance)}</span></div>
      <div class="vital-row"><span class="vital-label">Téléphone</span><span>${p?.telephone || '—'}</span></div>
      ${data.allergies ? `<div class="vital-row"><span class="vital-label">Allergies</span><span class="text-danger font-bold">${data.allergies}</span></div>` : ''}
      ${data.antecedents ? `<div class="vital-row"><span class="vital-label">Antécédents</span><span>${data.antecedents}</span></div>` : ''}
      <div class="vital-row"><span class="vital-label">Carte expirée le</span><span>${fmt.date(c?.expire_le)}</span></div>
      <a href="#/dme/${p?.id}" class="btn btn-primary btn-full mt-3">
        ${svgIcon('folder', 15)} Voir le dossier complet
      </a>
    </div>
  `;
}

async function generateQr() {
  const pid = document.getElementById('qr-patient-id').value;
  if (!pid) { showToast.warning('ID requis'); return; }

  try {
    const data = await carteApi.getQr(pid);
    const qrData = data.qr_code || data.qr;
    if (qrData) {
      const img = document.getElementById('qr-img');
      const dl = document.getElementById('qr-download');
      img.src = qrData.startsWith('data:') ? qrData : `data:image/png;base64,${qrData}`;
      dl.href = img.src;
      document.getElementById('qr-result').classList.remove('hidden');
    }
  } catch {
    // Demo QR
    showDemoQr();
    showToast.info('Mode démo', 'QR code simulé');
  }
}

function showDemoQr() {
  const result = document.getElementById('qr-result');
  result.classList.remove('hidden');
  // Show a placeholder
  result.innerHTML = `
    <div class="qr-container">
      <div style="width:200px;height:200px;background:#f0f0f0;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;color:#666;flex-direction:column;gap:8px">
        ${svgIcon('qr_code', 48)}
        <span>QR Demo</span>
      </div>
      <p style="font-size:12px;color:#666;text-align:center">Code QR de secours (démo)</p>
    </div>
  `;
}

function loadCartesTable() {
  const table = document.getElementById('cartes-table');
  if (!table) return;

  const demo = [
    { id: 1, patient: 'Martin Dupont', uid: '04:AB:CD:EF:12', statut: 'active', expire_le: '2029-01-15' },
    { id: 2, patient: 'Fatou Diallo', uid: '04:00:11:22:33', statut: 'active', expire_le: '2028-06-20' },
    { id: 3, patient: 'Ibrahim Touré', uid: '04:FF:AA:BB:CC', statut: 'expired', expire_le: '2025-03-10' },
    { id: 4, patient: 'Aissatou Kone', uid: '04:12:34:56:78', statut: 'revoked', expire_le: '2027-09-01' },
  ];

  renderCartesTable(demo);
}

function renderCartesTable(items) {
  const table = document.getElementById('cartes-table');
  if (!table) return;

  table.innerHTML = `
    <div class="table-container">
      <table class="table">
        <thead>
          <tr>
            <th>Patient</th>
            <th>UID NFC</th>
            <th>Statut</th>
            <th>Expiration</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(c => `
            <tr>
              <td class="font-bold">${c.patient}</td>
              <td><span class="font-mono text-sm">${c.uid}</span></td>
              <td>
                <span class="badge ${c.statut === 'active' ? 'badge-green' : c.statut === 'expired' ? 'badge-yellow' : 'badge-red'}">
                  <span class="status-dot ${c.statut === 'active' ? 'active' : 'inactive'}"></span>
                  ${c.statut}
                </span>
              </td>
              <td>${fmt.date(c.expire_le)}</td>
              <td>
                <div class="flex gap-2">
                  <button class="btn btn-ghost btn-sm" onclick="quickScanUid('${c.uid}')">
                    ${svgIcon('search', 13)} Scan
                  </button>
                  ${c.statut === 'active' && authState.isAdmin() ? `
                    <button class="btn btn-danger btn-sm" onclick="revokeCard(${c.id})">
                      ${svgIcon('trash', 13)}
                    </button>
                  ` : ''}
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

window.quickScanUid = function(uid) {
  document.getElementById('scan-uid').value = uid;
  scanNfc();
};

window.revokeCard = function(id) {
  const fields = [{ name: 'motif', label: 'Motif de révocation', required: true, placeholder: 'Perte, vol, expiration...' }];
  modal('Révoquer la carte #' + id,
    renderForm(fields),
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-danger" id="confirm-revoke">Révoquer</button>`
  );
  document.getElementById('confirm-revoke')?.addEventListener('click', async () => {
    const data = getFormData(fields);
    try {
      await carteApi.revoke(id, data.motif);
      closeModal();
      showToast.warning('Carte révoquée', `Carte #${id} révoquée : ${data.motif}`);
      loadCartesTable();
    } catch (err) {
      showToast.error('Erreur', err.message);
    }
  });
};

function filterCartes(term) {
  // Filter table rows
  const rows = document.querySelectorAll('#cartes-table tbody tr');
  rows.forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(term.toLowerCase()) ? '' : 'none';
  });
}

function showCreateForm() {
  const fields = [
    { name: 'patient_id', label: 'ID Patient', type: 'number', required: true },
    { name: 'uid_nfc', label: 'UID NFC', required: true, placeholder: '04:AB:CD:EF:12', hint: 'Format hexadécimal' },
    { name: 'duree_validite_ans', label: 'Durée de validité (ans)', type: 'number', default: '3', min: '1', max: '10' },
  ];
  modal('Créer une carte NFC',
    renderForm(fields),
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-primary" id="submit-carte">Créer</button>`
  );
  document.getElementById('submit-carte')?.addEventListener('click', async () => {
    const data = getFormData(fields);
    try {
      await carteApi.create(data);
      closeModal();
      showToast.success('Carte créée', `Carte NFC créée pour le patient #${data.patient_id}`);
      loadCartesTable();
    } catch (err) {
      showToast.error('Erreur', err.message);
    }
  });
}
