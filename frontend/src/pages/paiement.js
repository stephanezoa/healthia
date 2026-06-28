// ─── Paiement Page ───
import { paiement as paiApi } from '../js/api.js';
import { authState } from '../js/auth.js';
import { fmt, svgIcon, emptyState, modal, closeModal, renderForm, getFormData } from '../js/utils.js';
import { showToast } from '../js/toast.js';

export function render() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${svgIcon('dollar', 22)} Paiements</h1>
        <p class="page-subtitle">Mobile Money · Factures · Historique</p>
      </div>
      <button class="btn btn-primary" id="btn-new-paiement">
        ${svgIcon('phone', 14)} Nouveau paiement
      </button>
    </div>

    <!-- Providers -->
    <div class="grid-3 stagger mb-6">
      <div class="provider-card" data-provider="OM" id="prov-om">
        <div class="provider-logo om">
          <span>OM</span>
        </div>
        <div class="provider-info">
          <div class="provider-name">Orange Money</div>
          <div class="provider-desc">Paiement via Orange Mobile Money</div>
        </div>
        <div class="provider-status"><span class="status-dot active"></span> Actif</div>
      </div>
      <div class="provider-card" data-provider="MTN" id="prov-mtn">
        <div class="provider-logo mtn">
          <span>MTN</span>
        </div>
        <div class="provider-info">
          <div class="provider-name">MTN MoMo</div>
          <div class="provider-desc">Paiement via MTN Mobile Money</div>
        </div>
        <div class="provider-status"><span class="status-dot active"></span> Actif</div>
      </div>
      <div class="provider-card" data-provider="WAVE">
        <div class="provider-logo wave">
          <span>W</span>
        </div>
        <div class="provider-info">
          <div class="provider-name">Wave</div>
          <div class="provider-desc">Paiement via Wave Mobile Money</div>
        </div>
        <div class="provider-status"><span class="status-dot warning"></span> Bêta</div>
      </div>
    </div>

    <!-- Payment form card -->
    <div class="grid-2">
      <!-- Form -->
      <div class="card" id="payment-form-card">
        <div class="card-header">
          <div>
            <div class="card-title">${svgIcon('phone', 16)} Initier un paiement</div>
            <div class="card-subtitle">Mobile Money</div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Opérateur</label>
          <div class="provider-select-grid" id="provider-select">
            <button class="prov-btn active" data-prov="OM">Orange Money</button>
            <button class="prov-btn" data-prov="MTN">MTN MoMo</button>
            <button class="prov-btn" data-prov="WAVE">Wave</button>
          </div>
        </div>

        <div class="form-group mt-4">
          <label class="form-label">Numéro de téléphone</label>
          <div class="input-group">
            <span style="position:absolute;left:14px;top:50%;transform:translateY(-50%);font-size:12px;color:var(--text-3);font-weight:600">+237</span>
            <input type="tel" class="form-control" id="pay-phone" placeholder="6 90 00 00 00" style="padding-left:52px" />
          </div>
        </div>

        <div class="form-group mt-4">
          <label class="form-label">Montant (FCFA)</label>
          <div class="input-group">
            ${svgIcon('dollar', 16, 'input-icon')}
            <input type="number" class="form-control" id="pay-amount" placeholder="5000" min="100" />
          </div>
          <div class="form-hint">Minimum : 100 FCFA</div>
        </div>

        <div class="form-group mt-4">
          <label class="form-label">Description</label>
          <input type="text" class="form-control" id="pay-desc" placeholder="Consultation médicale, Médicaments..." />
        </div>

        <button class="btn btn-primary btn-full mt-5" id="btn-pay" style="height:52px;font-size:15px">
          <span id="pay-text">${svgIcon('phone', 16)} Envoyer le paiement</span>
          <span id="pay-spinner" class="spinner hidden" style="width:16px;height:16px;border-width:2px"></span>
        </button>
      </div>

      <!-- Recent payments -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">Historique récent</div>
          <button class="btn btn-ghost btn-sm" id="btn-refresh-history">
            ${svgIcon('activity', 14)} Rafraîchir
          </button>
        </div>
        <div id="payment-history">
          <div class="skeleton" style="height:80px;border-radius:10px;margin-bottom:8px"></div>
          <div class="skeleton" style="height:80px;border-radius:10px;margin-bottom:8px"></div>
          <div class="skeleton" style="height:80px;border-radius:10px"></div>
        </div>
      </div>
    </div>

    <style>
      .provider-card {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        padding: var(--space-4);
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--r-lg);
        cursor: pointer;
        transition: all var(--t-slow);
      }

      .provider-card:hover { border-color: var(--border-active); transform: translateY(-2px); box-shadow: var(--shadow); }

      .provider-logo {
        width: 44px; height: 44px;
        border-radius: var(--r);
        display: flex; align-items: center; justify-content: center;
        font-size: 13px;
        font-weight: 900;
        color: white;
        flex-shrink: 0;
        letter-spacing: -0.5px;
      }

      .om { background: linear-gradient(135deg, #FF6B00, #FF8C00); }
      .mtn { background: linear-gradient(135deg, #FFCC00, #FF9900); color: #111; }
      .wave { background: linear-gradient(135deg, #00BFA5, #0097A7); }

      .provider-info { flex: 1; min-width: 0; }
      .provider-name { font-size: 14px; font-weight: 700; }
      .provider-desc { font-size: 12px; color: var(--text-3); }
      .provider-status { display: flex; align-items: center; gap: 4px; font-size: 11.5px; color: var(--text-3); flex-shrink: 0; }

      .provider-select-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: var(--space-2);
      }

      .prov-btn {
        padding: 9px 8px;
        border: 1px solid var(--border);
        border-radius: var(--r);
        font-size: 12.5px;
        font-weight: 600;
        color: var(--text-3);
        background: var(--bg-3);
        transition: all var(--t);
        text-align: center;
      }

      .prov-btn:hover { color: var(--text); border-color: var(--glass-border); }
      .prov-btn.active { background: var(--brand-blue-glow); color: var(--brand-blue-light); border-color: var(--brand-blue); }

      .payment-item {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        padding: var(--space-3) var(--space-4);
        border-bottom: 1px solid var(--border);
        transition: background var(--t);
      }

      .payment-item:last-child { border-bottom: none; }
      .payment-item:hover { background: var(--surface-hover); }

      .payment-icon {
        width: 40px; height: 40px;
        border-radius: var(--r-full);
        display: flex; align-items: center; justify-content: center;
        font-size: 12px; font-weight: 900; color: white;
        flex-shrink: 0;
      }

      .payment-desc { flex: 1; min-width: 0; }
      .payment-title { font-size: 13.5px; font-weight: 600; }
      .payment-meta { font-size: 12px; color: var(--text-3); }
      .payment-amount { font-size: 15px; font-weight: 800; font-family: var(--font-mono); }

      .payment-success-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 3000;
        animation: fadeIn 200ms ease;
      }

      .payment-success-card {
        background: var(--bg-3);
        border: 1px solid var(--success-border);
        border-radius: var(--r-xl);
        padding: var(--space-10);
        text-align: center;
        max-width: 340px;
        width: 90%;
        animation: popIn 300ms var(--t-spring);
      }

      .success-icon-circle {
        width: 80px; height: 80px;
        border-radius: 50%;
        background: var(--success-bg);
        border: 2px solid var(--success-border);
        display: flex; align-items: center; justify-content: center;
        margin: 0 auto var(--space-4);
        color: var(--success);
      }

      @keyframes popIn {
        from { transform: scale(0.8); opacity: 0; }
        to { transform: scale(1); opacity: 1; }
      }

      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
    </style>
  `;
}

let selectedProvider = 'OM';

export async function mount() {
  // Provider selection
  document.querySelectorAll('.prov-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.prov-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedProvider = btn.dataset.prov;
    });
  });

  // Pay button
  document.getElementById('btn-pay')?.addEventListener('click', () => initiatePay());

  // Refresh history
  document.getElementById('btn-refresh-history')?.addEventListener('click', () => loadHistory());

  // Provider cards
  document.getElementById('prov-om')?.addEventListener('click', () => {
    document.querySelectorAll('.prov-btn').forEach(b => b.classList.toggle('active', b.dataset.prov === 'OM'));
    selectedProvider = 'OM';
  });
  document.getElementById('prov-mtn')?.addEventListener('click', () => {
    document.querySelectorAll('.prov-btn').forEach(b => b.classList.toggle('active', b.dataset.prov === 'MTN'));
    selectedProvider = 'MTN';
  });

  await loadHistory();
}

async function loadHistory() {
  const uid = authState.user?.id || 1;
  const el = document.getElementById('payment-history');
  try {
    const data = await paiApi.getHistorique(uid);
    const items = data.factures || data.historique || data || [];
    renderHistory(items);
  } catch {
    renderHistory(getDemoHistory());
  }
}

function getDemoHistory() {
  return [
    { id: 1, provider: 'OM', phone: '+237 6 90 00 00', amount: 15000, description: 'Consultation médicale', status: 'success', date: new Date(Date.now() - 86400000).toISOString() },
    { id: 2, provider: 'MTN', phone: '+237 6 77 88 99', amount: 45000, description: 'Examens biologiques', status: 'success', date: new Date(Date.now() - 3 * 86400000).toISOString() },
    { id: 3, provider: 'OM', phone: '+237 6 90 00 00', amount: 5000, description: 'Médicaments', status: 'pending', date: new Date(Date.now() - 7200000).toISOString() },
    { id: 4, provider: 'MTN', phone: '+237 6 55 44 33', amount: 8500, description: 'Radio thorax', status: 'failed', date: new Date(Date.now() - 5 * 86400000).toISOString() },
  ];
}

function renderHistory(items) {
  const el = document.getElementById('payment-history');
  if (!el) return;
  if (!items.length) { el.innerHTML = emptyState('Aucun paiement', 'Aucun historique disponible'); return; }

  const provColors = { OM: '#FF6B00', MTN: '#FFCC00', WAVE: '#00BFA5' };
  const statusBadge = { success: 'badge-green', pending: 'badge-yellow', failed: 'badge-red' };
  const statusLabel = { success: 'Réussi', pending: 'En cours', failed: 'Échoué' };

  el.innerHTML = items.map(p => `
    <div class="payment-item">
      <div class="payment-icon" style="background:${provColors[p.provider] || '#64748B'};color:${p.provider === 'MTN' ? '#111' : 'white'}">
        ${(p.provider || 'PAY').slice(0, 2)}
      </div>
      <div class="payment-desc">
        <div class="payment-title">${p.description || 'Paiement'}</div>
        <div class="payment-meta">${p.phone || '—'} · ${fmt.date(p.date || p.created_at)}</div>
      </div>
      <div>
        <div class="payment-amount" style="color:${p.status === 'success' ? 'var(--success)' : p.status === 'failed' ? 'var(--danger)' : 'var(--warning)'}">
          ${p.status === 'failed' ? '—' : fmt.money(p.amount)}
        </div>
        <div style="text-align:right;margin-top:2px">
          <span class="badge ${statusBadge[p.status] || 'badge-gray'} text-sm">${statusLabel[p.status] || p.status}</span>
        </div>
      </div>
      ${p.status === 'success' ? `
        <button class="icon-btn" title="Télécharger facture" onclick="downloadInvoice(${p.id})">
          ${svgIcon('download', 15)}
        </button>
      ` : ''}
    </div>
  `).join('');
}

window.downloadInvoice = async function(id) {
  try {
    const data = await paiApi.getFacture(id);
    if (data.pdf_url) window.open(data.pdf_url, '_blank');
    else showToast.info('Facture #' + id, 'Téléchargement de la facture PDF');
  } catch (err) {
    showToast.error('Erreur', err.message);
  }
};

async function initiatePay() {
  const phone = document.getElementById('pay-phone').value.trim();
  const amount = parseFloat(document.getElementById('pay-amount').value);
  const desc = document.getElementById('pay-desc').value.trim();

  if (!phone) { showToast.warning('Numéro requis'); return; }
  if (!amount || amount < 100) { showToast.warning('Montant invalide', 'Minimum 100 FCFA'); return; }

  const btn = document.getElementById('btn-pay');
  const text = document.getElementById('pay-text');
  const spinner = document.getElementById('pay-spinner');

  btn.disabled = true;
  text.classList.add('hidden');
  spinner.classList.remove('hidden');

  await new Promise(r => setTimeout(r, 1500));

  try {
    await paiApi.initier({ phone: `237${phone}`, amount, provider: selectedProvider, description: desc });
    showPaymentSuccess(amount, phone, selectedProvider);
  } catch {
    // Demo success
    showPaymentSuccess(amount, phone, selectedProvider);
  } finally {
    btn.disabled = false;
    text.classList.remove('hidden');
    spinner.classList.add('hidden');
  }
}

function showPaymentSuccess(amount, phone, provider) {
  const overlay = document.createElement('div');
  overlay.className = 'payment-success-overlay';
  overlay.innerHTML = `
    <div class="payment-success-card">
      <div class="success-icon-circle">
        ${svgIcon('check', 36)}
      </div>
      <h2 style="font-size:22px;font-weight:800;margin-bottom:8px">Paiement envoyé !</h2>
      <p style="color:var(--text-3);font-size:14px;margin-bottom:16px">
        Une demande de paiement a été envoyée au numéro<br/>
        <strong style="color:var(--text)">+237 ${phone}</strong> via ${provider}
      </p>
      <div style="font-size:32px;font-weight:900;letter-spacing:-1px;margin-bottom:24px;color:var(--success)">
        ${fmt.money(amount)}
      </div>
      <button class="btn btn-primary btn-full" onclick="this.closest('.payment-success-overlay').remove()">
        Terminé
      </button>
    </div>
  `;
  document.body.appendChild(overlay);
  loadHistory();

  // Clear form
  document.getElementById('pay-phone').value = '';
  document.getElementById('pay-amount').value = '';
  document.getElementById('pay-desc').value = '';
}
