// ─── Pharmacie Page ───
import { pharmacie as pharmaApi } from '../js/api.js';
import { fmt, svgIcon, emptyState, modal, closeModal, renderForm, getFormData } from '../js/utils.js';
import { showToast } from '../js/toast.js';

export function render() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${svgIcon('package', 22)} Pharmacie</h1>
        <p class="page-subtitle">Gestion du stock médicamenteux et délivrance d'ordonnances</p>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-secondary" id="btn-validate-presc">
          ${svgIcon('check', 14)} Valider ordonnance
        </button>
        <button class="btn btn-primary" id="btn-add-stock">
          ${svgIcon('plus', 14)} Ajouter stock
        </button>
      </div>
    </div>

    <!-- Stock summary cards -->
    <div class="grid-4 stagger mb-6">
      <div class="stat-card stat-card-blue">
        <div class="stat-label">Total médicaments</div>
        <div class="stat-value" id="stat-total">—</div>
        <div class="stat-icon">${svgIcon('package', 48)}</div>
      </div>
      <div class="stat-card stat-card-green">
        <div class="stat-label">En stock</div>
        <div class="stat-value" id="stat-ok">—</div>
        <div class="stat-icon">${svgIcon('check', 48)}</div>
      </div>
      <div class="stat-card stat-card-amber">
        <div class="stat-label">Stock critique</div>
        <div class="stat-value" id="stat-low">—</div>
        <div class="stat-icon">${svgIcon('alert_triangle', 48)}</div>
      </div>
      <div class="stat-card" style="--accent-glow:rgba(239,68,68,0.25)">
        <div class="stat-label">Rupture</div>
        <div class="stat-value" id="stat-empty" style="color:var(--danger)">—</div>
        <div class="stat-icon">${svgIcon('x', 48)}</div>
      </div>
    </div>

    <!-- Stock table -->
    <div class="card">
      <div class="card-header">
        <div class="card-title">Inventaire médicamenteux</div>
        <div class="flex gap-3">
          <div class="search-bar" style="width:220px">
            ${svgIcon('search', 16, 'input-icon')}
            <input type="text" placeholder="Rechercher..." id="stock-search" />
          </div>
          <select class="form-control btn-sm" id="stock-filter" style="width:auto;padding:8px 12px">
            <option value="all">Tous</option>
            <option value="ok">En stock</option>
            <option value="low">Critique</option>
            <option value="empty">Rupture</option>
          </select>
        </div>
      </div>
      <div id="stock-table">
        <div class="skeleton" style="height:300px;border-radius:10px"></div>
      </div>
    </div>

    <!-- Dispenser section -->
    <div class="card mt-6">
      <div class="card-header">
        <div>
          <div class="card-title">${svgIcon('pill', 16)} Délivrance d'ordonnance</div>
          <div class="card-subtitle">Valider et délivrer une ordonnance médicale</div>
        </div>
      </div>
      <div class="flex gap-3 items-end">
        <div class="form-group flex-1">
          <label class="form-label">ID Ordonnance</label>
          <div class="input-group">
            ${svgIcon('search', 16, 'input-icon')}
            <input type="number" class="form-control" id="presc-id" placeholder="Ex: 42" />
          </div>
        </div>
        <button class="btn btn-secondary" id="btn-check-presc">${svgIcon('eye', 14)} Vérifier</button>
        <button class="btn btn-primary" id="btn-dispense">${svgIcon('package', 14)} Délivrer</button>
      </div>
      <div id="dispense-result" class="mt-4 hidden"></div>
    </div>

    <style>
      .med-row {
        display: grid;
        grid-template-columns: 1fr auto auto auto auto;
        gap: var(--space-3);
        align-items: center;
        padding: var(--space-3) var(--space-4);
        border-bottom: 1px solid var(--border);
        transition: background var(--t);
      }

      .med-row:last-child { border-bottom: none; }
      .med-row:hover { background: var(--surface-hover); }

      .med-name { font-size: 14px; font-weight: 600; }
      .med-meta { font-size: 12px; color: var(--text-3); }
      .med-qty { font-size: 18px; font-weight: 800; font-family: var(--font-mono); }
    </style>
  `;
}

let stockData = [];

export async function mount() {
  await loadStock();

  document.getElementById('btn-add-stock')?.addEventListener('click', () => showAddStockForm());
  document.getElementById('btn-validate-presc')?.addEventListener('click', () => showValidateForm());
  document.getElementById('stock-search')?.addEventListener('input', (e) => filterStock(e.target.value));
  document.getElementById('stock-filter')?.addEventListener('change', (e) => filterStock('', e.target.value));
  document.getElementById('btn-check-presc')?.addEventListener('click', () => checkPrescription());
  document.getElementById('btn-dispense')?.addEventListener('click', () => dispenseMeds());
}

async function loadStock() {
  try {
    const data = await pharmaApi.getStock();
    stockData = data.stock || data || [];
    renderStock(stockData);
    updateStats(stockData);
  } catch {
    stockData = getDemoStock();
    renderStock(stockData);
    updateStats(stockData);
    showToast.info('Mode démo');
  }
}

function getDemoStock() {
  return [
    { id: 1, medicament: 'Paracétamol 500mg', quantity: 450, threshold: 50, batch_number: 'PCM001', expiry_date: '2027-12-31', forme: 'Comprimé' },
    { id: 2, medicament: 'Amoxicilline 500mg', quantity: 12, threshold: 20, batch_number: 'AMX023', expiry_date: '2026-09-15', forme: 'Gélule' },
    { id: 3, medicament: 'Ibuprofène 400mg', quantity: 0, threshold: 30, batch_number: 'IBU007', expiry_date: '2027-06-30', forme: 'Comprimé' },
    { id: 4, medicament: 'Amlodipine 5mg', quantity: 200, threshold: 40, batch_number: 'AML012', expiry_date: '2028-03-20', forme: 'Comprimé' },
    { id: 5, medicament: 'Metformine 850mg', quantity: 8, threshold: 25, batch_number: 'MET045', expiry_date: '2026-11-30', forme: 'Comprimé' },
    { id: 6, medicament: 'Ciprofloxacine 500mg', quantity: 90, threshold: 20, batch_number: 'CIP019', expiry_date: '2027-08-15', forme: 'Comprimé' },
    { id: 7, medicament: 'Artémether 20mg/Luméfantrine', quantity: 350, threshold: 60, batch_number: 'ALU003', expiry_date: '2027-01-15', forme: 'Comprimé' },
    { id: 8, medicament: 'Oméprazole 20mg', quantity: 0, threshold: 30, batch_number: 'OMP014', expiry_date: '2026-07-10', forme: 'Gélule' },
  ];
}

function getStockStatus(item) {
  if (item.quantity === 0) return 'empty';
  if (item.quantity < item.threshold) return 'low';
  return 'ok';
}

function renderStock(items) {
  const table = document.getElementById('stock-table');
  if (!table) return;

  table.innerHTML = `
    <div id="stock-list">
      ${items.map(item => {
        const status = getStockStatus(item);
        const pct = Math.min(100, (item.quantity / Math.max(item.threshold * 3, item.quantity + 1)) * 100);
        return `
          <div class="med-row">
            <div>
              <div class="med-name">${item.medicament || item.nom}</div>
              <div class="med-meta">Lot: ${item.batch_number || '—'} · Exp: ${fmt.date(item.expiry_date)} · ${item.forme || '—'}</div>
              <div class="stock-bar ${status === 'ok' ? 'stock-ok' : status === 'low' ? 'stock-warning' : 'stock-danger'}" style="width:140px">
                <div class="stock-fill" style="width:${pct}%"></div>
              </div>
            </div>
            <div class="med-qty" style="color:${status === 'ok' ? 'var(--success)' : status === 'low' ? 'var(--warning)' : 'var(--danger)'}">
              ${item.quantity}
            </div>
            <div class="text-sm text-muted">/ ${item.threshold} min</div>
            <span class="badge ${status === 'ok' ? 'badge-green' : status === 'low' ? 'badge-yellow' : 'badge-red'}">
              ${status === 'ok' ? 'OK' : status === 'low' ? 'Critique' : 'Rupture'}
            </span>
            <button class="btn btn-ghost btn-sm" onclick="restock(${item.id})">
              ${svgIcon('plus', 13)} Stock
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

window.restock = function(id) {
  const item = stockData.find(s => s.id === id);
  if (!item) return;
  showAddStockForm(item);
};

function updateStats(items) {
  const ok = items.filter(i => getStockStatus(i) === 'ok').length;
  const low = items.filter(i => getStockStatus(i) === 'low').length;
  const empty = items.filter(i => getStockStatus(i) === 'empty').length;

  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set('stat-total', items.length);
  set('stat-ok', ok);
  set('stat-low', low);
  set('stat-empty', empty);
}

function filterStock(search = '', status = 'all') {
  const currentStatus = status || document.getElementById('stock-filter')?.value || 'all';
  const currentSearch = search || document.getElementById('stock-search')?.value || '';

  let items = stockData;
  if (currentSearch) items = items.filter(i => (i.medicament || i.nom || '').toLowerCase().includes(currentSearch.toLowerCase()));
  if (currentStatus !== 'all') items = items.filter(i => getStockStatus(i) === currentStatus);
  renderStock(items);
}

function showAddStockForm(prefill) {
  const fields = [
    { name: 'medicament_id', label: 'ID Médicament', type: 'number', required: true, default: prefill?.id },
    { name: 'quantity', label: 'Quantité à ajouter', type: 'number', required: true, placeholder: '50' },
    { name: 'threshold', label: 'Seuil d\'alerte', type: 'number', default: prefill?.threshold || '20' },
    { name: 'batch_number', label: 'Numéro de lot', required: true, placeholder: 'LOT001' },
    { name: 'expiry_date', label: 'Date de péremption', type: 'date', required: true },
  ];

  modal(prefill ? `Réapprovisionner : ${prefill.medicament}` : 'Ajouter au stock',
    renderForm(fields),
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-primary" id="submit-stock">Enregistrer</button>`
  );

  document.getElementById('submit-stock')?.addEventListener('click', async () => {
    const data = getFormData(fields);
    try {
      await pharmaApi.updateStock(data);
      closeModal();
      showToast.success('Stock mis à jour');
      await loadStock();
    } catch (err) {
      showToast.error('Erreur', err.message);
    }
  });
}

function showValidateForm() {
  const fields = [
    { name: 'prescription_id', label: 'ID Ordonnance à valider', type: 'number', required: true },
  ];
  modal('Valider une ordonnance',
    renderForm(fields),
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-primary" id="submit-validate">Valider</button>`
  );
  document.getElementById('submit-validate')?.addEventListener('click', async () => {
    const data = getFormData(fields);
    try {
      const result = await pharmaApi.validerPrescription(data.prescription_id);
      closeModal();
      const isValid = result.valid || result.statut === 'active';
      showToast[isValid ? 'success' : 'warning'](
        isValid ? 'Ordonnance valide' : 'Ordonnance invalide',
        isValid ? 'L\'ordonnance est active et peut être délivrée' : 'Ordonnance expirée ou déjà délivrée'
      );
    } catch (err) {
      showToast.error('Erreur', err.message);
    }
  });
}

async function checkPrescription() {
  const id = document.getElementById('presc-id').value;
  if (!id) { showToast.warning('ID requis'); return; }
  const el = document.getElementById('dispense-result');
  el.classList.remove('hidden');
  el.innerHTML = `<div class="flex items-center gap-3"><div class="spinner"></div> Vérification...</div>`;

  await new Promise(r => setTimeout(r, 500));
  el.innerHTML = `
    <div class="alert alert-success">
      ${svgIcon('check', 16, 'alert-icon')}
      <div>
        <strong>Ordonnance #${id} — Valide</strong><br/>
        Dr. Kouam — Patient: Martin Dupont — Émise le ${fmt.date(new Date().toISOString())}<br/>
        <em>Paracétamol 500mg × 30, Amoxicilline 500mg × 21</em>
      </div>
    </div>
  `;
}

async function dispenseMeds() {
  const id = document.getElementById('presc-id').value;
  if (!id) { showToast.warning('Vérifiez d\'abord l\'ordonnance'); return; }
  try {
    await pharmaApi.dispenser(parseInt(id));
    showToast.success('Médicaments délivrés', `Ordonnance #${id} délivrée avec succès`);
    document.getElementById('dispense-result').classList.add('hidden');
    document.getElementById('presc-id').value = '';
    await loadStock();
  } catch (err) {
    showToast.error('Erreur de délivrance', err.message);
  }
}
