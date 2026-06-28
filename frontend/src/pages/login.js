// ─── Login Page — Split Screen ───
import { auth, token } from '../js/api.js';
import { authState } from '../js/auth.js';
import { showToast } from '../js/toast.js';
import { svgIcon } from '../js/utils.js';

export function render() {
  return `
    <div class="login-page">

      <!-- LEFT PANEL — Branding & Info -->
      <div class="login-left">
        <div class="ll-orb ll-orb-1"></div>
        <div class="ll-orb ll-orb-2"></div>
        <div class="ll-orb ll-orb-3"></div>

        <div class="ll-content">
          <div class="ll-logo">
            <div class="ll-logo-mark">
              <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
                <rect width="44" height="44" rx="13" fill="url(#llg)"/>
                <path d="M22 10v24M10 22h24" stroke="white" stroke-width="3.5" stroke-linecap="round"/>
                <defs>
                  <linearGradient id="llg" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#2563EB"/><stop offset="1" stop-color="#059669"/>
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <span class="ll-logo-text">MediCare</span>
          </div>

          <h1 class="ll-headline">La santé numérique<br/>au bout des doigts</h1>
          <p class="ll-desc">Plateforme médicale intégrée — dossiers patients, rendez-vous, pharmacie et intelligence artificielle médicale.</p>

          <div class="ll-features">
            <div class="ll-feature">
              <div class="ll-feat-icon" style="background:rgba(37,99,235,0.15);color:#60A5FA">${svgIcon('folder', 18)}</div>
              <div><div class="ll-feat-title">Dossier Médical Électronique</div><div class="ll-feat-sub">Historique complet du patient</div></div>
            </div>
            <div class="ll-feature">
              <div class="ll-feat-icon" style="background:rgba(16,185,129,0.15);color:#34D399">${svgIcon('brain', 18)}</div>
              <div><div class="ll-feat-title">IA Médicale</div><div class="ll-feat-sub">Interactions & aide au diagnostic</div></div>
            </div>
            <div class="ll-feature">
              <div class="ll-feat-icon" style="background:rgba(139,92,246,0.15);color:#A78BFA">${svgIcon('nfc', 18)}</div>
              <div><div class="ll-feat-title">Carte NFC & QR Code</div><div class="ll-feat-sub">Identification instantanée</div></div>
            </div>
            <div class="ll-feature">
              <div class="ll-feat-icon" style="background:rgba(245,158,11,0.15);color:#FBBF24">${svgIcon('phone', 18)}</div>
              <div><div class="ll-feat-title">Paiement Mobile Money</div><div class="ll-feat-sub">Orange Money · MTN · Wave</div></div>
            </div>
          </div>

          <!-- Demo credentials panel -->
          <div class="ll-creds">
            <div class="ll-creds-title">${svgIcon('lock', 13)} Comptes de démonstration</div>
            <div class="ll-creds-list">
              <button class="ll-cred-item" data-email="medecin@hopital.cm" data-pw="Password123!" data-role="Médecin">
                <div class="ll-cred-dot" style="background:#60A5FA"></div>
                <div class="ll-cred-info">
                  <span class="ll-cred-role">Médecin</span>
                  <span class="ll-cred-email">medecin@hopital.cm</span>
                </div>
                <span class="ll-cred-use">Utiliser →</span>
              </button>
              <button class="ll-cred-item" data-email="admin@hopital.cm" data-pw="Password123!" data-role="Admin">
                <div class="ll-cred-dot" style="background:#FBBF24"></div>
                <div class="ll-cred-info">
                  <span class="ll-cred-role">Admin</span>
                  <span class="ll-cred-email">admin@hopital.cm</span>
                </div>
                <span class="ll-cred-use">Utiliser →</span>
              </button>
              <button class="ll-cred-item" data-email="super@hopital.cm" data-pw="Password123!" data-role="Super Admin">
                <div class="ll-cred-dot" style="background:#F87171"></div>
                <div class="ll-cred-info">
                  <span class="ll-cred-role">Super Admin</span>
                  <span class="ll-cred-email">super@hopital.cm</span>
                </div>
                <span class="ll-cred-use">Utiliser →</span>
              </button>
              <button class="ll-cred-item" data-email="infirmier@hopital.cm" data-pw="Password123!" data-role="Infirmier">
                <div class="ll-cred-dot" style="background:#A78BFA"></div>
                <div class="ll-cred-info">
                  <span class="ll-cred-role">Infirmier</span>
                  <span class="ll-cred-email">infirmier@hopital.cm</span>
                </div>
                <span class="ll-cred-use">Utiliser →</span>
              </button>
              <button class="ll-cred-item" data-email="patient@hopital.cm" data-pw="Password123!" data-role="Patient">
                <div class="ll-cred-dot" style="background:#34D399"></div>
                <div class="ll-cred-info">
                  <span class="ll-cred-role">Patient</span>
                  <span class="ll-cred-email">patient@hopital.cm</span>
                </div>
                <span class="ll-cred-use">Utiliser →</span>
              </button>
              <button class="ll-cred-item" data-email="secretaire@hopital.cm" data-pw="Password123!" data-role="Secrétaire">
                <div class="ll-cred-dot" style="background:#94A3B8"></div>
                <div class="ll-cred-info">
                  <span class="ll-cred-role">Secrétaire</span>
                  <span class="ll-cred-email">secretaire@hopital.cm</span>
                </div>
                <span class="ll-cred-use">Utiliser →</span>
              </button>
            </div>
            <div class="ll-creds-pw">
              Mot de passe universel : <code>Password123!</code>
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT PANEL — Auth Form -->
      <div class="login-right">
        <!-- Mobile-only logo -->
        <div class="lr-mobile-logo">
          <svg width="32" height="32" viewBox="0 0 44 44" fill="none">
            <rect width="44" height="44" rx="13" fill="url(#mlg)"/>
            <path d="M22 10v24M10 22h24" stroke="white" stroke-width="3.5" stroke-linecap="round"/>
            <defs><linearGradient id="mlg" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#2563EB"/><stop offset="1" stop-color="#059669"/></linearGradient></defs>
          </svg>
          <span>MediCare</span>
        </div>

        <div class="lr-inner">
          <div class="lr-header">
            <h2 class="lr-title">Connexion</h2>
            <p class="lr-subtitle">Accédez à votre espace médical sécurisé</p>
          </div>

          <!-- Method tabs -->
          <div class="method-switcher">
            <button class="method-btn active" data-method="email">
              ${svgIcon('lock', 15)}<span>Email</span>
            </button>
            <button class="method-btn" data-method="nfc">
              ${svgIcon('nfc', 15)}<span>NFC</span>
            </button>
            <button class="method-btn" data-method="qr">
              ${svgIcon('qr_code', 15)}<span>QR Code</span>
            </button>
          </div>

          <!-- EMAIL FORM -->
          <form id="form-email" class="auth-form" autocomplete="on" novalidate>
            <div class="form-group">
              <label class="form-label" for="login-email">Adresse e-mail</label>
              <div class="input-group">
                ${svgIcon('users', 16, 'input-icon')}
                <input type="email" class="form-control" id="login-email"
                  placeholder="medecin@hopital.cm" autocomplete="email" />
              </div>
            </div>
            <div class="form-group mt-4">
              <label class="form-label" for="login-pw">Mot de passe</label>
              <div class="input-group input-suffix">
                ${svgIcon('lock', 16, 'input-icon')}
                <input type="password" class="form-control" id="login-pw"
                  placeholder="••••••••" autocomplete="current-password" />
                <span class="suffix-btn" id="toggle-pw">${svgIcon('eye', 16)}</span>
              </div>
            </div>

            <div id="demo-badge" class="demo-badge hidden">
              <span id="demo-badge-text"></span>
              <button type="button" id="clear-demo" class="demo-clear">✕</button>
            </div>

            <button type="submit" class="btn-login" id="btn-login-submit">
              <span id="login-btn-text">Se connecter</span>
              <span id="login-spinner" class="spinner hidden"
                style="width:16px;height:16px;border-width:2px;border-color:rgba(255,255,255,0.3);border-top-color:white"></span>
            </button>
          </form>

          <!-- NFC FORM -->
          <form id="form-nfc" class="auth-form hidden">
            <div class="nfc-zone">
              <div class="nfc-rings">
                <div class="nfc-ring r1"></div>
                <div class="nfc-ring r2"></div>
                <div class="nfc-ring r3"></div>
                <div class="nfc-core">
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                    <path d="M6 8.32a7.43 7.43 0 0 1 0 7.36"/>
                    <path d="M9.46 6.21a11.76 11.76 0 0 1 0 11.58"/>
                    <path d="M12.91 4.1a15.91 15.91 0 0 1 .01 15.8"/>
                    <path d="M16.37 2a20.16 20.16 0 0 1 0 20"/>
                  </svg>
                </div>
              </div>
              <p class="nfc-hint">Approchez votre carte médicale</p>
            </div>
            <div class="divider-text mb-4"><span>ou saisir l'UID manuellement</span></div>
            <div class="form-group">
              <label class="form-label">UID Carte NFC</label>
              <div class="input-group">
                ${svgIcon('nfc', 16, 'input-icon')}
                <input type="text" class="form-control font-mono" id="nfc-uid"
                  placeholder="04:AB:CD:EF:12:34" autocomplete="off" />
              </div>
              <div class="form-hint">Démo : <code style="color:var(--brand-blue-light)">04:AB:CD:EF:12:34</code></div>
            </div>
            <button type="submit" class="btn-login mt-4">Authentifier par NFC</button>
          </form>

          <!-- QR FORM -->
          <form id="form-qr" class="auth-form hidden">
            <div class="qr-zone">
              <div class="qr-frame-box">
                <div class="qr-corner c-tl"></div>
                <div class="qr-corner c-tr"></div>
                <div class="qr-corner c-bl"></div>
                <div class="qr-corner c-br"></div>
                <div class="qr-scan-beam"></div>
                <div class="qr-inner-icon">${svgIcon('qr_code', 36)}</div>
              </div>
              <p class="nfc-hint">Scannez votre QR code de secours</p>
            </div>
            <div class="divider-text mb-4"><span>ou saisir le token</span></div>
            <div class="form-group">
              <label class="form-label">Token QR Code</label>
              <div class="input-group">
                ${svgIcon('shield', 16, 'input-icon')}
                <input type="text" class="form-control font-mono" id="qr-token"
                  placeholder="qr_xxxxxxxxxxxxxxxx" autocomplete="off" />
              </div>
            </div>
            <button type="submit" class="btn-login mt-4">Valider le QR Code</button>
          </form>

          <p class="auth-footer-link mt-4" style="text-align:center;font-size:13px;color:var(--text-3)">
            Pas encore de compte ? <a href="#/register" style="color:var(--brand-blue-light);font-weight:600">Créer un compte</a>
          </p>
          <p class="lr-security">
            ${svgIcon('shield', 13)} Connexion sécurisée TLS · Données chiffrées · RGPD
          </p>
        </div>
      </div>
    </div>

    <style>
      /* LAYOUT */
      .login-page {
        display: flex;
        min-height: 100dvh;
        background: var(--bg);
        overflow: hidden;
      }

      /* LEFT */
      .login-left {
        flex: 1;
        position: relative;
        background: linear-gradient(145deg, #060B18 0%, #0C1A30 55%, #071220 100%);
        border-right: 1px solid var(--border);
        display: flex;
        align-items: center;
        padding: 60px 56px;
        overflow: hidden;
        min-width: 0;
      }

      .ll-orb {
        position: absolute;
        border-radius: 50%;
        filter: blur(90px);
        pointer-events: none;
      }
      .ll-orb-1 { width:520px;height:520px;background:radial-gradient(circle,rgba(37,99,235,.2) 0%,transparent 70%);top:-200px;left:-150px;animation:orbDrift 12s ease-in-out infinite; }
      .ll-orb-2 { width:400px;height:400px;background:radial-gradient(circle,rgba(5,150,105,.14) 0%,transparent 70%);bottom:-130px;right:-70px;animation:orbDrift 15s ease-in-out infinite reverse; }
      .ll-orb-3 { width:280px;height:280px;background:radial-gradient(circle,rgba(124,58,237,.1) 0%,transparent 70%);top:45%;left:45%;animation:orbDrift 18s ease-in-out infinite; }

      @keyframes orbDrift {
        0%,100% { transform:translate(0,0); }
        33% { transform:translate(28px,-36px); }
        66% { transform:translate(-18px,24px); }
      }

      .ll-content { position:relative;z-index:1;max-width:460px;width:100%; }

      .ll-logo { display:flex;align-items:center;gap:12px;margin-bottom:36px; }
      .ll-logo-mark { filter:drop-shadow(0 4px 18px rgba(37,99,235,.5)); }
      .ll-logo-text {
        font-size:22px;font-weight:800;letter-spacing:-.5px;
        background:linear-gradient(135deg,#F1F5F9 30%,#94A3B8 100%);
        -webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;
      }

      .ll-headline {
        font-size:34px;font-weight:800;letter-spacing:-1.2px;line-height:1.15;
        margin-bottom:16px;
        background:linear-gradient(135deg,#F1F5F9 0%,#64748B 100%);
        -webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;
      }

      .ll-desc { font-size:14px;color:var(--text-3);line-height:1.75;margin-bottom:32px;max-width:380px; }

      .ll-features { display:flex;flex-direction:column;gap:10px;margin-bottom:32px; }
      .ll-feature {
        display:flex;align-items:center;gap:12px;
        padding:12px 14px;
        background:rgba(255,255,255,.03);
        border:1px solid rgba(255,255,255,.06);
        border-radius:var(--r-md);
        transition:all var(--t);
      }
      .ll-feature:hover { background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.1); }
      .ll-feat-icon { width:38px;height:38px;border-radius:var(--r);display:flex;align-items:center;justify-content:center;flex-shrink:0; }
      .ll-feat-title { font-size:13.5px;font-weight:600;color:var(--text); }
      .ll-feat-sub { font-size:11.5px;color:var(--text-3);margin-top:1px; }

      /* CREDENTIALS */
      .ll-creds { background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.07);border-radius:var(--r-lg);padding:16px; }
      .ll-creds-title { font-size:10.5px;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:.09em;display:flex;align-items:center;gap:5px;margin-bottom:12px; }
      .ll-creds-list { display:flex;flex-direction:column;gap:6px;margin-bottom:12px; }
      .ll-cred-item {
        display:flex;align-items:center;gap:10px;
        padding:8px 12px;
        border-radius:var(--r);
        background:rgba(255,255,255,.035);
        border:1px solid rgba(255,255,255,.06);
        cursor:pointer;
        transition:all var(--t);
        text-align:left;width:100%;
      }
      .ll-cred-item:hover { background:rgba(37,99,235,.14);border-color:rgba(37,99,235,.35); }
      .ll-cred-dot { width:7px;height:7px;border-radius:50%;flex-shrink:0; }
      .ll-cred-info { flex:1;display:flex;align-items:center;gap:10px;min-width:0; }
      .ll-cred-role { font-size:11.5px;font-weight:700;color:var(--text);min-width:74px;flex-shrink:0; }
      .ll-cred-email { font-size:11px;color:var(--text-3);font-family:var(--font-mono);overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
      .ll-cred-use { font-size:10.5px;color:var(--brand-blue-light);font-weight:700;opacity:0;transition:opacity var(--t);flex-shrink:0; }
      .ll-cred-item:hover .ll-cred-use { opacity:1; }
      .ll-creds-pw { font-size:11.5px;color:var(--text-3);padding-top:12px;border-top:1px solid rgba(255,255,255,.06); }
      .ll-creds-pw code {
        background:rgba(37,99,235,.15);color:var(--brand-blue-light);
        padding:2px 8px;border-radius:var(--r-sm);
        font-family:var(--font-mono);font-size:12px;font-weight:700;
      }

      /* RIGHT */
      .login-right {
        width:480px;flex-shrink:0;
        display:flex;flex-direction:column;align-items:center;justify-content:center;
        padding:48px 40px;
        background:var(--bg-2);
        overflow-y:auto;
      }

      .lr-mobile-logo {
        display:none;align-items:center;gap:10px;
        font-size:18px;font-weight:800;color:var(--text);
        margin-bottom:36px;
        filter:drop-shadow(0 2px 12px rgba(37,99,235,.5));
      }

      .lr-inner { width:100%;max-width:380px; }

      .lr-header { margin-bottom:24px; }
      .lr-title { font-size:26px;font-weight:800;letter-spacing:-.5px;margin-bottom:6px; }
      .lr-subtitle { font-size:14px;color:var(--text-3); }

      /* METHOD TABS */
      .method-switcher {
        display:grid;grid-template-columns:repeat(3,1fr);gap:4px;
        background:var(--bg-3);padding:4px;
        border-radius:var(--r-md);border:1px solid var(--border);
        margin-bottom:24px;
      }
      .method-btn {
        display:flex;align-items:center;justify-content:center;gap:6px;
        padding:10px 8px;
        border-radius:calc(var(--r-md) - 3px);
        font-size:13px;font-weight:600;color:var(--text-3);
        transition:all var(--t);
      }
      .method-btn svg { width:15px;height:15px;flex-shrink:0; }
      .method-btn:hover { color:var(--text); }
      .method-btn.active {
        background:var(--surface-2);color:var(--brand-blue-light);
        box-shadow:0 1px 6px rgba(0,0,0,.35);
        border:1px solid var(--border-active);
      }

      /* FORMS */
      .auth-form.hidden { display:none; }

      /* CTA BUTTON */
      .btn-login {
        display:flex;align-items:center;justify-content:center;gap:8px;
        width:100%;height:52px;
        background:linear-gradient(135deg,#2563EB,#1D4ED8);
        color:white;font-size:15px;font-weight:700;font-family:var(--font);
        border-radius:var(--r-md);border:none;cursor:pointer;
        margin-top:20px;
        transition:all var(--t-slow);
        box-shadow:0 4px 20px rgba(37,99,235,.35),inset 0 1px 0 rgba(255,255,255,.12);
        position:relative;overflow:hidden;
      }
      .btn-login::before {
        content:'';position:absolute;inset:0;
        background:linear-gradient(135deg,rgba(255,255,255,.12) 0%,transparent 60%);
        opacity:0;transition:opacity var(--t);
      }
      .btn-login:hover { transform:translateY(-1px);box-shadow:0 8px 30px rgba(37,99,235,.5),inset 0 1px 0 rgba(255,255,255,.12); }
      .btn-login:hover::before { opacity:1; }
      .btn-login:active { transform:scale(.98); }
      .btn-login:disabled { opacity:.5;cursor:not-allowed;transform:none; }

      /* DEMO BADGE */
      .demo-badge {
        display:flex;align-items:center;justify-content:space-between;
        margin-top:12px;padding:8px 12px;
        background:rgba(37,99,235,.1);border:1px solid rgba(37,99,235,.25);
        border-radius:var(--r);font-size:12.5px;color:var(--brand-blue-light);font-weight:500;
      }
      .demo-clear { color:var(--text-3);font-size:14px;padding:0 4px;transition:color var(--t); }
      .demo-clear:hover { color:var(--danger); }

      /* NFC */
      .nfc-zone { display:flex;flex-direction:column;align-items:center;gap:16px;padding:28px 0 20px; }
      .nfc-rings { position:relative;width:110px;height:110px;display:flex;align-items:center;justify-content:center; }
      .nfc-ring { position:absolute;border-radius:50%;border:1.5px solid var(--brand-blue);opacity:0;animation:nfcExpand 2.4s ease-out infinite; }
      .r1 { width:58px;height:58px;animation-delay:0s; }
      .r2 { width:80px;height:80px;animation-delay:.4s; }
      .r3 { width:104px;height:104px;animation-delay:.8s; }
      @keyframes nfcExpand { 0% { transform:scale(.7);opacity:.8; } 100% { transform:scale(1);opacity:0; } }
      .nfc-core {
        width:50px;height:50px;border-radius:50%;
        background:rgba(37,99,235,.15);border:1.5px solid var(--brand-blue);
        display:flex;align-items:center;justify-content:center;color:var(--brand-blue-light);
        box-shadow:0 0 20px rgba(37,99,235,.3);
        animation:nfcPulse 2s ease-in-out infinite;z-index:1;
      }
      @keyframes nfcPulse { 0%,100% { box-shadow:0 0 10px rgba(37,99,235,.2); } 50% { box-shadow:0 0 28px rgba(37,99,235,.5); } }
      .nfc-hint { font-size:13.5px;color:var(--text-2);font-weight:500; }

      /* QR */
      .qr-zone { display:flex;flex-direction:column;align-items:center;gap:16px;padding:28px 0 20px; }
      .qr-frame-box { width:150px;height:150px;position:relative;display:flex;align-items:center;justify-content:center; }
      .qr-corner { position:absolute;width:22px;height:22px;border-color:var(--brand-blue-light);border-style:solid; }
      .c-tl { top:0;left:0;border-width:3px 0 0 3px;border-radius:5px 0 0 0; }
      .c-tr { top:0;right:0;border-width:3px 3px 0 0;border-radius:0 5px 0 0; }
      .c-bl { bottom:0;left:0;border-width:0 0 3px 3px;border-radius:0 0 0 5px; }
      .c-br { bottom:0;right:0;border-width:0 3px 3px 0;border-radius:0 0 5px 0; }
      .qr-scan-beam {
        position:absolute;left:6px;right:6px;height:2px;
        background:linear-gradient(90deg,transparent,var(--brand-blue-light) 40%,var(--brand-blue-light) 60%,transparent);
        animation:qrScan 2s ease-in-out infinite;
      }
      @keyframes qrScan { 0%{top:8px;opacity:0;} 5%{opacity:1;} 95%{opacity:1;} 100%{top:calc(100% - 10px);opacity:0;} }
      .qr-inner-icon { color:var(--text-4); }

      .lr-security { display:flex;align-items:center;justify-content:center;gap:6px;margin-top:24px;font-size:11.5px;color:var(--text-4); }

      /* RESPONSIVE — Tablet */
      @media (max-width: 1100px) {
        .login-left { padding:44px 36px; }
        .ll-headline { font-size:26px; }
        .ll-features { display:none; }
      }

      /* RESPONSIVE — Mobile */
      @media (max-width: 768px) {
        .login-page { flex-direction:column; }
        .login-left { display:none; }
        .login-right { width:100%;min-height:100dvh;padding:56px 20px 40px;justify-content:flex-start; }
        .lr-mobile-logo { display:flex; }
        .lr-inner { max-width:100%; }
        .lr-title { font-size:22px; }
        .method-btn span { display:none; }
        .method-btn { padding:12px;justify-content:center; }
        .ll-creds-list { display:grid;grid-template-columns:1fr 1fr; }
      }
    </style>
  `;
}

export function mount() {
  const methodBtns = document.querySelectorAll('.method-btn');
  const forms = {
    email: document.getElementById('form-email'),
    nfc:   document.getElementById('form-nfc'),
    qr:    document.getElementById('form-qr'),
  };

  // Tab switching
  methodBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      methodBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      Object.values(forms).forEach(f => f?.classList.add('hidden'));
      forms[btn.dataset.method]?.classList.remove('hidden');
    });
  });

  // Toggle password
  document.getElementById('toggle-pw')?.addEventListener('click', () => {
    const inp = document.getElementById('login-pw');
    if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
  });

  // Demo credential click → autofill
  document.querySelectorAll('.ll-cred-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const { email, pw, role } = btn.dataset;

      // Switch to email tab
      methodBtns.forEach(b => b.classList.toggle('active', b.dataset.method === 'email'));
      Object.values(forms).forEach(f => f?.classList.add('hidden'));
      forms.email?.classList.remove('hidden');

      // Fill
      const eEl = document.getElementById('login-email');
      const pEl = document.getElementById('login-pw');
      if (eEl) eEl.value = email;
      if (pEl) pEl.value = pw;

      // Badge
      const badge = document.getElementById('demo-badge');
      const text  = document.getElementById('demo-badge-text');
      if (badge && text) {
        text.textContent = `✓ ${role} — ${email}`;
        badge.classList.remove('hidden');
      }

      showToast.info(`Compte ${role}`, 'Identifiants remplis — cliquez Se connecter');
    });
  });

  document.getElementById('clear-demo')?.addEventListener('click', () => {
    document.getElementById('demo-badge')?.classList.add('hidden');
    const eEl = document.getElementById('login-email');
    const pEl = document.getElementById('login-pw');
    if (eEl) eEl.value = '';
    if (pEl) pEl.value = '';
  });

  // Email submit
  document.getElementById('form-email')?.addEventListener('submit', async e => {
    e.preventDefault();
    const email = document.getElementById('login-email')?.value?.trim();
    const pw    = document.getElementById('login-pw')?.value;
    if (!email || !pw) { showToast.warning('Champs requis', 'Email et mot de passe obligatoires'); return; }

    const btn     = document.getElementById('btn-login-submit');
    const btnText = document.getElementById('login-btn-text');
    const spinner = document.getElementById('login-spinner');
    btn.disabled = true;
    btnText?.classList.add('hidden');
    spinner?.classList.remove('hidden');

    try {
      const resp = await auth.login(email, pw);
      handleAuthSuccess(resp);
    } catch (err) {
      showToast.error('Connexion échouée', err.message);
    } finally {
      btn.disabled = false;
      btnText?.classList.remove('hidden');
      spinner?.classList.add('hidden');
    }
  });

  // NFC submit
  document.getElementById('form-nfc')?.addEventListener('submit', async e => {
    e.preventDefault();
    const uid = document.getElementById('nfc-uid')?.value?.trim();
    if (!uid) { showToast.warning('UID requis'); return; }
    try { handleAuthSuccess(await auth.loginNfc(uid)); }
    catch (err) { showToast.error('NFC échoué', err.message); }
  });

  // QR submit
  document.getElementById('form-qr')?.addEventListener('submit', async e => {
    e.preventDefault();
    const qr = document.getElementById('qr-token')?.value?.trim();
    if (!qr) { showToast.warning('Token requis'); return; }
    try { handleAuthSuccess(await auth.loginQr(qr)); }
    catch (err) { showToast.error('QR invalide', err.message); }
  });
}

function handleAuthSuccess(resp) {
  const role = (resp.user?.role || '').toUpperCase();
  const isMedical = ['MEDECIN', 'ADMIN', 'SUPER_ADMIN', 'INFIRMIER'].includes(role);

  if (isMedical) {
    // Generate a simulated 6-digit OTP code
    const code = Math.floor(100000 + Math.random() * 900000);
    const backdrop = document.getElementById('modal-backdrop');
    const body = document.getElementById('modal-body');
    const footer = document.getElementById('modal-footer');
    const title = document.getElementById('modal-title');

    if (backdrop && body && footer && title) {
      title.textContent = '🔒 Double Authentification (2FA)';
      body.innerHTML = `
        <div style="text-align:center;padding:var(--space-4) 0">
          <div style="width:54px;height:54px;border-radius:50%;background:var(--warning-bg);color:var(--warning);display:flex;align-items:center;justify-content:center;margin:0 auto var(--space-4)">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <p style="font-size:13.5px;color:var(--text-2);margin-bottom:var(--space-4)">
            Un code de sécurité à 6 chiffres a été généré pour votre compte médical.<br/>
            <strong>Saisissez le code ci-dessous pour valider :</strong>
          </p>
          <div style="font-size:32px;font-weight:900;letter-spacing:6px;color:var(--brand-blue-light);font-family:var(--font-mono);padding:12px 20px;background:var(--brand-blue-glow);border-radius:var(--r-md);display:inline-block;margin-bottom:var(--space-4)">
            ${code}
          </div>
          <p style="font-size:11px;color:var(--text-4);margin-bottom:var(--space-4)">⚠️ Démo : utilisez le code ci-dessus</p>
          <div class="input-group" style="max-width:200px;margin:0 auto">
            <input type="text" class="form-control text-center font-mono" id="login-otp-input" placeholder="000000" maxlength="6" style="font-size:20px;font-weight:700;letter-spacing:4px;text-align:center" />
          </div>
        </div>
      `;
      footer.innerHTML = `
        <button class="btn btn-ghost" id="btn-cancel-otp">Annuler</button>
        <button class="btn btn-primary" id="btn-verify-login-otp">Vérifier</button>
      `;
      backdrop.removeAttribute('hidden');

      document.getElementById('btn-cancel-otp')?.addEventListener('click', () => {
        backdrop.setAttribute('hidden', '');
      });

      document.getElementById('btn-verify-login-otp')?.addEventListener('click', () => {
        const entered = document.getElementById('login-otp-input').value.trim();
        if (entered === String(code)) {
          backdrop.setAttribute('hidden', '');
          completeLogin(resp);
        } else {
          showToast.error('Code de sécurité incorrect');
        }
      });
      return;
    }
  }

  // Patient or fallback
  completeLogin(resp);
}

function completeLogin(resp) {
  if (resp.access_token)  token.set(resp.access_token);
  if (resp.refresh_token) token.setRefresh(resp.refresh_token);
  if (resp.user)          authState.save(resp.user);
  const name = resp.user?.prenom ? ` ${resp.user.prenom}` : '';
  showToast.success('Connexion réussie', `Bienvenue${name} !`);
  window.location.hash = '#/dashboard';
}
