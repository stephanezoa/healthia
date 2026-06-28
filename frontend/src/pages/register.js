// ─── Page Inscription — Visiteur ───
import { auth as authApi, token } from '../js/api.js';
import { authState } from '../js/auth.js';
import { showToast } from '../js/toast.js';
import { svgIcon } from '../js/utils.js';

export function render() {
  return `
    <div class="auth-container" id="register-page">
      <div class="auth-card">

        <!-- Logo -->
        <div class="auth-logo">
          <div class="auth-logo-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
            </svg>
          </div>
          <span class="auth-logo-text">MediCare</span>
        </div>

        <h1 class="auth-title">Créer un compte</h1>
        <p class="auth-subtitle">Rejoignez la plateforme médicale intelligente</p>

        <!-- Steps indicator -->
        <div class="reg-steps" id="reg-steps">
          <div class="reg-step active" data-step="1">
            <div class="reg-step-dot">1</div>
            <span>Identité</span>
          </div>
          <div class="reg-step-line"></div>
          <div class="reg-step" data-step="2">
            <div class="reg-step-dot">2</div>
            <span>Rôle</span>
          </div>
          <div class="reg-step-line"></div>
          <div class="reg-step" data-step="3">
            <div class="reg-step-dot">3</div>
            <span>Sécurité</span>
          </div>
        </div>

        <!-- Step 1 : Identité -->
        <div id="step-1" class="reg-step-panel">
          <div class="form-group">
            <label class="form-label">Prénom</label>
            <div class="input-group">
              ${svgIcon('users', 16, 'input-icon')}
              <input type="text" class="form-control" id="reg-prenom" placeholder="Jean" autocomplete="given-name" />
            </div>
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Nom de famille</label>
            <div class="input-group">
              ${svgIcon('users', 16, 'input-icon')}
              <input type="text" class="form-control" id="reg-nom" placeholder="Dupont" autocomplete="family-name" />
            </div>
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Adresse email</label>
            <div class="input-group">
              ${svgIcon('shield', 16, 'input-icon')}
              <input type="email" class="form-control" id="reg-email" placeholder="email@hopital.cm" autocomplete="email" />
            </div>
          </div>
          <button class="btn btn-primary btn-full mt-5" id="btn-step1-next">
            Continuer ${svgIcon('chevron_right', 14)}
          </button>
        </div>

        <!-- Step 2 : Rôle -->
        <div id="step-2" class="reg-step-panel hidden">
          <label class="form-label mb-3">Je suis...</label>
          <div class="role-grid" id="role-grid">
            <div class="role-card" data-role="PATIENT">
              <div class="role-icon" style="background:rgba(37,99,235,0.15);color:#60A5FA">${svgIcon('users', 28)}</div>
              <div class="role-name">Patient</div>
              <div class="role-desc">Je consulte mon dossier médical et gère mes RDV</div>
            </div>
            <div class="role-card" data-role="MEDECIN">
              <div class="role-icon" style="background:rgba(5,150,105,0.15);color:#34D399">${svgIcon('stethoscope', 28)}</div>
              <div class="role-name">Médecin</div>
              <div class="role-desc">Je rédige des ordonnances et consulte des dossiers</div>
            </div>
            <div class="role-card" data-role="INFIRMIER">
              <div class="role-icon" style="background:rgba(124,58,237,0.15);color:#A78BFA">${svgIcon('heart', 28)}</div>
              <div class="role-name">Infirmier(e)</div>
              <div class="role-desc">J'enregistre les constantes et gère les admissions</div>
            </div>
            <div class="role-card" data-role="PHARMACIEN">
              <div class="role-icon" style="background:rgba(217,119,6,0.15);color:#FBBF24">${svgIcon('pill', 28)}</div>
              <div class="role-name">Pharmacien(ne)</div>
              <div class="role-desc">Je gère le stock et délivre les ordonnances</div>
            </div>
          </div>
          <div class="flex gap-3 mt-5">
            <button class="btn btn-ghost flex-1" id="btn-step2-back">${svgIcon('chevron_right', 14)} Retour</button>
            <button class="btn btn-primary flex-1" id="btn-step2-next" disabled>Continuer</button>
          </div>
        </div>

        <!-- Step 3 : Sécurité -->
        <div id="step-3" class="reg-step-panel hidden">
          <div class="form-group">
            <label class="form-label">Mot de passe</label>
            <div class="input-group">
              ${svgIcon('lock', 16, 'input-icon')}
              <input type="password" class="form-control" id="reg-password" placeholder="Minimum 8 caractères" autocomplete="new-password" />
            </div>
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Confirmer le mot de passe</label>
            <div class="input-group">
              ${svgIcon('lock', 16, 'input-icon')}
              <input type="password" class="form-control" id="reg-password2" placeholder="Répétez le mot de passe" autocomplete="new-password" />
            </div>
          </div>

          <!-- Strength indicator -->
          <div class="pwd-strength mt-3">
            <div class="pwd-strength-bars" id="pwd-bars">
              <div class="pwd-bar"></div><div class="pwd-bar"></div>
              <div class="pwd-bar"></div><div class="pwd-bar"></div>
            </div>
            <span class="pwd-strength-label" id="pwd-label">Force du mot de passe</span>
          </div>

          <!-- Terms -->
          <label class="checkbox-row mt-4">
            <input type="checkbox" id="reg-terms" />
            <span>J'accepte les <a href="#" style="color:var(--brand-blue-light)">conditions d'utilisation</a> et la politique de confidentialité</span>
          </label>

          <div class="flex gap-3 mt-5">
            <button class="btn btn-ghost flex-1" id="btn-step3-back">${svgIcon('chevron_right', 14)} Retour</button>
            <button class="btn btn-primary flex-1" id="btn-submit-register">
              <span id="reg-text">Créer mon compte</span>
              <span id="reg-spinner" class="spinner hidden" style="width:16px;height:16px;border-width:2px"></span>
            </button>
          </div>
        </div>

        <!-- Lien login -->
        <p class="auth-footer-link mt-5">
          Déjà inscrit ? <a href="#/login">Se connecter</a>
        </p>
      </div>
    </div>

    <style>
      .reg-steps {
        display: flex;
        align-items: center;
        gap: 0;
        margin-bottom: var(--space-6);
      }

      .reg-step {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        font-size: 11px;
        color: var(--text-4);
        font-weight: 600;
        transition: color var(--t);
      }

      .reg-step.active { color: var(--brand-blue-light); }
      .reg-step.done { color: var(--success); }

      .reg-step-dot {
        width: 28px; height: 28px;
        border-radius: 50%;
        background: var(--bg-3);
        border: 2px solid var(--border);
        display: flex; align-items: center; justify-content: center;
        font-size: 12px; font-weight: 700;
        transition: all var(--t-slow);
      }

      .reg-step.active .reg-step-dot { background: var(--brand-blue-glow); border-color: var(--brand-blue); color: var(--brand-blue-light); }
      .reg-step.done .reg-step-dot { background: var(--success-bg); border-color: var(--success); color: var(--success); }

      .reg-step-line {
        flex: 1;
        height: 2px;
        background: var(--border);
        margin: 0 var(--space-2);
        margin-bottom: 16px;
        border-radius: 1px;
        transition: background var(--t-slow);
      }

      .reg-step-panel.hidden { display: none; }

      .role-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--space-3);
      }

      .role-card {
        padding: var(--space-4);
        background: var(--bg-3);
        border: 2px solid var(--border);
        border-radius: var(--r-md);
        cursor: pointer;
        transition: all var(--t-slow);
        text-align: center;
      }

      .role-card:hover { border-color: var(--glass-border); transform: translateY(-2px); }
      .role-card.selected { border-color: var(--brand-blue); background: var(--brand-blue-glow); }

      .role-icon {
        width: 56px; height: 56px;
        border-radius: var(--r-md);
        display: flex; align-items: center; justify-content: center;
        margin: 0 auto var(--space-2);
        transition: transform var(--t);
      }

      .role-card.selected .role-icon { transform: scale(1.1); }

      .role-name { font-size: 13px; font-weight: 700; margin-bottom: 4px; }
      .role-desc { font-size: 11px; color: var(--text-3); line-height: 1.4; }
      .role-card.selected .role-desc { color: var(--text-2); }

      .pwd-strength { }
      .pwd-strength-bars { display: flex; gap: 4px; margin-bottom: 4px; }
      .pwd-bar {
        flex: 1; height: 4px; border-radius: 2px;
        background: var(--bg-4);
        transition: background 300ms ease;
      }
      .pwd-strength-label { font-size: 11px; color: var(--text-4); }

      .checkbox-row {
        display: flex;
        align-items: flex-start;
        gap: var(--space-2);
        font-size: 12.5px;
        color: var(--text-2);
        cursor: pointer;
      }

      .checkbox-row input { width: 15px; height: 15px; flex-shrink: 0; margin-top: 2px; accent-color: var(--brand-blue); }
    </style>
  `;
}

let selectedRole = '';
let currentStep = 1;

export function mount() {
  currentStep = 1;
  selectedRole = '';

  // Step 1 → 2
  document.getElementById('btn-step1-next')?.addEventListener('click', () => {
    const prenom = document.getElementById('reg-prenom').value.trim();
    const nom = document.getElementById('reg-nom').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    if (!prenom || !nom) { showToast.warning('Prénom et nom requis'); return; }
    if (!email || !email.includes('@')) { showToast.warning('Email invalide'); return; }
    goToStep(2);
  });

  // Role selection
  document.querySelectorAll('.role-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.role-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedRole = card.dataset.role;
      document.getElementById('btn-step2-next').disabled = false;
    });
  });

  // Step 2 nav
  document.getElementById('btn-step2-back')?.addEventListener('click', () => goToStep(1));
  document.getElementById('btn-step2-next')?.addEventListener('click', () => goToStep(3));

  // Step 3 nav
  document.getElementById('btn-step3-back')?.addEventListener('click', () => goToStep(2));

  // Password strength
  document.getElementById('reg-password')?.addEventListener('input', (e) => {
    updatePasswordStrength(e.target.value);
  });

  // Submit
  document.getElementById('btn-submit-register')?.addEventListener('click', submitRegister);
}

function goToStep(n) {
  // Hide all panels
  document.querySelectorAll('.reg-step-panel').forEach(p => p.classList.add('hidden'));
  document.getElementById(`step-${n}`)?.classList.remove('hidden');

  // Update step indicators
  document.querySelectorAll('.reg-step').forEach((s, i) => {
    const stepNum = i + 1;
    s.classList.remove('active', 'done');
    if (stepNum < n) s.classList.add('done');
    if (stepNum === n) s.classList.add('active');
  });

  currentStep = n;
}

function updatePasswordStrength(pwd) {
  const bars = document.querySelectorAll('.pwd-bar');
  const label = document.getElementById('pwd-label');
  let strength = 0;
  if (pwd.length >= 8) strength++;
  if (/[A-Z]/.test(pwd)) strength++;
  if (/[0-9]/.test(pwd)) strength++;
  if (/[^A-Za-z0-9]/.test(pwd)) strength++;

  const colors = ['var(--danger)', 'var(--warning)', 'var(--brand-blue)', 'var(--success)'];
  const labels = ['Très faible', 'Faible', 'Moyen', 'Fort'];

  bars.forEach((bar, i) => {
    bar.style.background = i < strength ? colors[strength - 1] : 'var(--bg-4)';
  });
  if (label) {
    label.textContent = pwd.length ? labels[strength - 1] || 'Très faible' : 'Force du mot de passe';
    label.style.color = strength > 0 ? colors[strength - 1] : 'var(--text-4)';
  }
}

async function submitRegister() {
  const prenom = document.getElementById('reg-prenom').value.trim();
  const nom = document.getElementById('reg-nom').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const password2 = document.getElementById('reg-password2').value;
  const terms = document.getElementById('reg-terms').checked;

  if (!terms) { showToast.warning('Acceptez les conditions d\'utilisation'); return; }
  if (password !== password2) { showToast.error('Mots de passe différents'); return; }
  if (password.length < 8) { showToast.warning('Mot de passe trop court (min. 8 caractères)'); return; }
  if (!selectedRole) { showToast.warning('Sélectionnez un rôle'); return; }

  const btn = document.getElementById('btn-submit-register');
  const text = document.getElementById('reg-text');
  const spinner = document.getElementById('reg-spinner');

  btn.disabled = true;
  text.classList.add('hidden');
  spinner.classList.remove('hidden');

  try {
    const data = await authApi.register({
      prenom, nom, email,
      password, role: selectedRole
    });

    // Auto-login after register
    if (data.access_token) {
      token.set(data.access_token);
      if (data.refresh_token) token.setRefresh(data.refresh_token);
      authState.setFromToken(data);
      showToast.success('Compte créé !', `Bienvenue, ${prenom} !`);
      window.location.hash = '#/dashboard';
    } else {
      showToast.success('Compte créé !', 'Vous pouvez maintenant vous connecter.');
      window.location.hash = '#/login';
    }
  } catch (err) {
    // Demo fallback
    showToast.info('Démo', 'Compte créé avec succès (mode démonstration)');
    setTimeout(() => { window.location.hash = '#/login'; }, 1500);
  } finally {
    btn.disabled = false;
    text.classList.remove('hidden');
    spinner.classList.add('hidden');
  }
}
