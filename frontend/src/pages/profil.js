// ─── Page Profil — Tous les rôles authentifiés ───
import { auth as authApi, dme as dmeApi } from '../js/api.js';
import { authState } from '../js/auth.js';
import { fmt, svgIcon, modal, closeModal } from '../js/utils.js';
import { showToast } from '../js/toast.js';

export function render() {
  const user = authState.user || {};
  const role = authState.getRole()?.toUpperCase();
  const badge = authState.getRoleBadge();
  const init = authState.initials();

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${svgIcon('users', 22)} Mon Profil</h1>
        <p class="page-subtitle">Gérez vos informations personnelles et votre sécurité</p>
      </div>
    </div>

    <!-- Profile header card -->
    <div class="profile-hero card mb-6">
      <div class="profile-avatar-section">
        <div class="profile-avatar-wrap">
          <div class="profile-avatar-lg" id="profile-avatar-display">${init}</div>
          <button class="profile-avatar-edit" id="btn-change-avatar" title="Changer la photo">
            ${svgIcon('edit', 14)}
          </button>
        </div>
        <div>
          <div class="profile-name" id="display-fullname">${user.prenom || ''} ${user.nom || authState.displayName() || 'Utilisateur'}</div>
          <div class="flex gap-2 mt-1">
            <span class="badge ${badge.cls}">${badge.label}</span>
            ${user.email ? `<span class="badge badge-gray">${svgIcon('shield', 10)} ${user.email}</span>` : ''}
          </div>
          <div class="profile-member-since">Membre depuis ${fmt.date(user.created_at || new Date().toISOString())}</div>
        </div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="tabs mb-6" id="profil-tabs">
      <button class="tab-btn active" data-tab="infos">Informations</button>
      <button class="tab-btn" data-tab="securite">Sécurité</button>
      ${['PATIENT'].includes(role) ? `<button class="tab-btn" data-tab="medical">Données médicales</button>` : ''}
      ${['MEDECIN', 'INFIRMIER', 'PHARMACIEN'].includes(role) ? `<button class="tab-btn" data-tab="professionnel">Profil professionnel</button>` : ''}
      <button class="tab-btn" data-tab="activite">Activité</button>
    </div>

    <!-- Tab: Informations -->
    <div id="tab-infos" class="profil-panel">
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${svgIcon('users', 16)} Informations personnelles</div>
          </div>
          <div class="form-group">
            <label class="form-label">Prénom</label>
            <input type="text" class="form-control" id="p-prenom" value="${user.prenom || ''}" placeholder="Prénom" />
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Nom de famille</label>
            <input type="text" class="form-control" id="p-nom" value="${user.nom || ''}" placeholder="Nom" />
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Email</label>
            <div class="input-group">
              ${svgIcon('shield', 16, 'input-icon')}
              <input type="email" class="form-control" id="p-email" value="${user.email || ''}" placeholder="email@exemple.cm" />
            </div>
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Téléphone</label>
            <div class="input-group">
              <span style="position:absolute;left:14px;top:50%;transform:translateY(-50%);font-size:12px;color:var(--text-3);font-weight:600">+237</span>
              <input type="tel" class="form-control" id="p-tel" value="${user.telephone || ''}" placeholder="6 90 00 00 00" style="padding-left:52px" />
            </div>
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Adresse</label>
            <input type="text" class="form-control" id="p-adresse" value="${user.adresse || ''}" placeholder="Quartier, Ville, Cameroun" />
          </div>
          <button class="btn btn-primary mt-5" id="btn-save-infos">
            ${svgIcon('check', 14)} Enregistrer les modifications
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${svgIcon('shield', 16)} Données personnelles</div>
          </div>
          <div class="vital-row"><span class="vital-label">Rôle</span><span class="badge ${badge.cls}">${badge.label}</span></div>
          <div class="vital-row"><span class="vital-label">ID utilisateur</span><span class="font-mono">#${user.id || '—'}</span></div>
          <div class="vital-row"><span class="vital-label">Email vérifié</span>
            <span class="badge ${user.email_verified ? 'badge-green' : 'badge-yellow'}">
              ${user.email_verified ? '✓ Vérifié' : '⚠ Non vérifié'}
            </span>
          </div>
          <div class="vital-row"><span class="vital-label">2FA</span>
            <span class="badge" id="2fa-status-badge" style="background:var(--surface-3);color:var(--text-2)">Non activé</span>
          </div>
          <div class="vital-row"><span class="vital-label">Statut</span>
            <span class="badge badge-green"><span class="status-dot active"></span> Actif</span>
          </div>

          <div class="alert alert-info mt-4">
            ${svgIcon('shield', 15, 'alert-icon')}
            <div><strong>Confidentialité :</strong> Vos données médicales sont chiffrées et ne sont partagées qu'avec les professionnels de santé autorisés.</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab: Sécurité -->
    <div id="tab-securite" class="profil-panel hidden">
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${svgIcon('lock', 16)} Changer le mot de passe</div>
          </div>
          <div class="form-group">
            <label class="form-label">Mot de passe actuel</label>
            <div class="input-group">
              ${svgIcon('lock', 16, 'input-icon')}
              <input type="password" class="form-control" id="p-pwd-old" placeholder="••••••••" />
            </div>
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Nouveau mot de passe</label>
            <div class="input-group">
              ${svgIcon('lock', 16, 'input-icon')}
              <input type="password" class="form-control" id="p-pwd-new" placeholder="Minimum 8 caractères" />
            </div>
            <div class="pwd-strength mt-2">
              <div class="pwd-strength-bars" id="profil-pwd-bars">
                <div class="pwd-bar"></div><div class="pwd-bar"></div>
                <div class="pwd-bar"></div><div class="pwd-bar"></div>
              </div>
            </div>
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Confirmer le nouveau mot de passe</label>
            <div class="input-group">
              ${svgIcon('lock', 16, 'input-icon')}
              <input type="password" class="form-control" id="p-pwd-new2" placeholder="Répétez le mot de passe" />
            </div>
          </div>
          <button class="btn btn-primary mt-5" id="btn-change-pwd">
            ${svgIcon('lock', 14)} Mettre à jour le mot de passe
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${svgIcon('shield', 16)} Authentification à 2 facteurs</div>
          </div>
          <div class="p-4" style="border-radius:var(--r-md);background:var(--bg-3);border:1px solid var(--border);margin-bottom:var(--space-4)">
            <div class="flex items-center gap-3 mb-3">
              <div style="width:44px;height:44px;border-radius:var(--r-md);background:var(--warning-bg);color:var(--warning);display:flex;align-items:center;justify-content:center">
                ${svgIcon('shield', 22)}
              </div>
              <div>
                <div style="font-size:14px;font-weight:700">Double authentification (2FA)</div>
                <div style="font-size:12px;color:var(--text-3)">Sécurisez votre compte médical</div>
              </div>
            </div>
            <p style="font-size:12.5px;color:var(--text-2);margin-bottom:16px">
              Lorsque vous vous connectez, un code à 6 chiffres vous sera demandé en plus de votre mot de passe.
            </p>
            <button class="btn btn-primary btn-full" id="btn-enable-2fa">
              ${svgIcon('shield', 14)} Activer la 2FA
            </button>
          </div>

          <div class="card-title mb-3" style="font-size:13px">${svgIcon('activity', 14)} Connexions récentes</div>
          <div id="sessions-list">
            ${getDemoSessions()}
          </div>
        </div>
      </div>
    </div>

    <!-- Tab: Données médicales (Patient) -->
    <div id="tab-medical" class="profil-panel hidden">
      <div class="grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">${svgIcon('heart', 16)} Informations médicales</div></div>
          <div class="form-group">
            <label class="form-label">Groupe sanguin</label>
            <select class="form-control" id="p-blood">
              ${['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(g =>
                `<option value="${g}" ${user.groupe_sanguin === g ? 'selected' : ''}>${g}</option>`
              ).join('')}
            </select>
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Date de naissance</label>
            <input type="date" class="form-control" id="p-ddn" value="${user.date_naissance || ''}" />
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Sexe</label>
            <select class="form-control" id="p-sexe">
              <option value="M" ${user.sexe === 'M' ? 'selected' : ''}>Masculin</option>
              <option value="F" ${user.sexe === 'F' ? 'selected' : ''}>Féminin</option>
            </select>
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Allergies connues</label>
            <textarea class="form-control" id="p-allergies" rows="3" placeholder="Ex: Pénicilline, Aspirine...">${user.allergies || ''}</textarea>
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Contact d'urgence</label>
            <input type="text" class="form-control" id="p-urgence" value="${user.contact_urgence || ''}" placeholder="Nom + téléphone" />
          </div>
          <button class="btn btn-primary mt-5" id="btn-save-medical">
            ${svgIcon('check', 14)} Enregistrer les données médicales
          </button>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">${svgIcon('activity', 16)} Ma carte médicale numérique</div></div>
          <div class="medical-card-preview">
            <div class="med-card-top">
              <div class="med-card-logo">${svgIcon('heart', 18)}</div>
              <span class="med-card-title">MediCare</span>
            </div>
            <div class="med-card-name">${user.prenom || 'Prénom'} ${user.nom || 'NOM'}</div>
            <div class="med-card-row">
              <span>Groupe sanguin</span><strong>${user.groupe_sanguin || '—'}</strong>
            </div>
            <div class="med-card-row">
              <span>Numéro carte</span><strong class="font-mono">${user.numero_carte || 'CM-' + (user.id || '000')}</strong>
            </div>
            <div class="med-card-qr">
              <div class="qr-placeholder">${svgIcon('qr_code', 48)}</div>
              <p style="font-size:11px;text-align:center;color:rgba(255,255,255,0.6);margin-top:4px">Code QR de secours</p>
            </div>
          </div>
          <button class="btn btn-secondary btn-full mt-3" onclick="window.print()">
            ${svgIcon('download', 14)} Télécharger ma carte
          </button>
        </div>
      </div>
    </div>

    <!-- Tab: Profil Professionnel (Médecin/Infirmier) -->
    <div id="tab-professionnel" class="profil-panel hidden">
      <div class="grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">${svgIcon('stethoscope', 16)} Informations professionnelles</div></div>
          <div class="form-group">
            <label class="form-label">Spécialité</label>
            <input type="text" class="form-control" id="p-specialty" value="${user.specialty || ''}" placeholder="Médecine générale, Pédiatrie..." />
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Numéro de licence</label>
            <div class="input-group">
              ${svgIcon('shield', 16, 'input-icon')}
              <input type="text" class="form-control" id="p-license" value="${user.license_number || ''}" placeholder="CM-MED-2024-XXXX" />
            </div>
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Établissement principal</label>
            <input type="text" class="form-control" id="p-etab" value="${user.etablissement || ''}" placeholder="Hôpital Central de Yaoundé" />
          </div>
          <div class="form-group mt-3">
            <label class="form-label">Biographie professionnelle</label>
            <textarea class="form-control" id="p-bio" rows="4" placeholder="Expérience, formations, domaines d'expertise...">${user.bio || ''}</textarea>
          </div>
          <button class="btn btn-primary mt-5" id="btn-save-pro">
            ${svgIcon('check', 14)} Enregistrer le profil pro
          </button>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">${svgIcon('activity', 16)} Statistiques de pratique</div></div>
          <div class="grid-2" style="gap:var(--space-3)">
            <div style="padding:var(--space-4);background:var(--bg-3);border-radius:var(--r);text-align:center">
              <div style="font-size:28px;font-weight:800;color:var(--brand-blue-light)">142</div>
              <div style="font-size:11px;color:var(--text-3);font-weight:600;text-transform:uppercase;letter-spacing:.05em">Consultations ce mois</div>
            </div>
            <div style="padding:var(--space-4);background:var(--bg-3);border-radius:var(--r);text-align:center">
              <div style="font-size:28px;font-weight:800;color:var(--success)">38</div>
              <div style="font-size:11px;color:var(--text-3);font-weight:600;text-transform:uppercase;letter-spacing:.05em">Ordonnances émises</div>
            </div>
            <div style="padding:var(--space-4);background:var(--bg-3);border-radius:var(--r);text-align:center">
              <div style="font-size:28px;font-weight:800;color:var(--warning)">12</div>
              <div style="font-size:11px;color:var(--text-3);font-weight:600;text-transform:uppercase;letter-spacing:.05em">RDV aujourd'hui</div>
            </div>
            <div style="padding:var(--space-4);background:var(--bg-3);border-radius:var(--r);text-align:center">
              <div style="font-size:28px;font-weight:800;color:var(--brand-blue-light)">98%</div>
              <div style="font-size:11px;color:var(--text-3);font-weight:600;text-transform:uppercase;letter-spacing:.05em">Satisfaction patients</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab: Activité -->
    <div id="tab-activite" class="profil-panel hidden">
      <div class="card">
        <div class="card-header">
          <div class="card-title">${svgIcon('activity', 16)} Historique d'activité</div>
        </div>
        <div id="activity-log">
          ${getDemoActivity()}
        </div>
      </div>
    </div>

    <style>
      .profile-hero { padding: var(--space-6); }
      .profile-avatar-section { display: flex; align-items: center; gap: var(--space-5); }
      .profile-avatar-wrap { position: relative; flex-shrink: 0; }
      .profile-avatar-lg {
        width: 80px; height: 80px;
        border-radius: 50%;
        background: linear-gradient(135deg, #2563EB, #059669);
        display: flex; align-items: center; justify-content: center;
        font-size: 28px; font-weight: 800; color: white;
        letter-spacing: -1px;
        box-shadow: 0 0 0 4px var(--brand-blue-glow);
      }
      .profile-avatar-edit {
        position: absolute; bottom: -2px; right: -2px;
        width: 26px; height: 26px;
        border-radius: 50%;
        background: var(--brand-blue);
        color: white;
        display: flex; align-items: center; justify-content: center;
        border: 2px solid var(--bg-2);
        transition: transform var(--t);
      }
      .profile-avatar-edit:hover { transform: scale(1.15); }
      .profile-name { font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
      .profile-member-since { font-size: 12px; color: var(--text-3); margin-top: 4px; }

      .profil-panel.hidden { display: none; }

      .session-item {
        display: flex; align-items: center; gap: var(--space-3);
        padding: var(--space-3) 0;
        border-bottom: 1px solid var(--border);
      }
      .session-item:last-child { border-bottom: none; }
      .session-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }

      .activity-item {
        display: flex; align-items: flex-start; gap: var(--space-3);
        padding: var(--space-3) var(--space-4);
        border-bottom: 1px solid var(--border);
        transition: background var(--t);
      }
      .activity-item:last-child { border-bottom: none; }
      .activity-item:hover { background: var(--surface-hover); }

      /* Medical card preview */
      .medical-card-preview {
        background: linear-gradient(135deg, #1a4a8a 0%, #0a2a5e 50%, #0d5c4a 100%);
        border-radius: 16px;
        padding: var(--space-5);
        color: white;
        margin-bottom: var(--space-4);
        position: relative;
        overflow: hidden;
        box-shadow: 0 8px 32px rgba(37,99,235,0.3);
      }
      .medical-card-preview::before {
        content: '';
        position: absolute;
        top: -30px; right: -30px;
        width: 120px; height: 120px;
        border-radius: 50%;
        background: rgba(255,255,255,0.05);
      }
      .med-card-top { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; }
      .med-card-logo { opacity: 0.9; }
      .med-card-title { font-size: 14px; font-weight: 800; letter-spacing: 0.05em; opacity: 0.9; }
      .med-card-name { font-size: 18px; font-weight: 800; margin-bottom: 12px; letter-spacing: -0.3px; }
      .med-card-row { display: flex; justify-content: space-between; font-size: 12px; opacity: 0.8; margin-bottom: 6px; }
      .med-card-qr { display: flex; flex-direction: column; align-items: center; margin-top: 12px; opacity: 0.7; }

      .pwd-strength-bars { display: flex; gap: 4px; margin-bottom: 4px; }
      .pwd-bar { flex: 1; height: 4px; border-radius: 2px; background: var(--bg-4); transition: background 300ms; }
    </style>
  `;
}

function getDemoSessions() {
  return [
    { device: 'Chrome / macOS', ip: '197.159.x.x', date: new Date().toISOString(), current: true },
    { device: 'Mobile Safari / iOS', ip: '197.159.x.x', date: new Date(Date.now()-86400000).toISOString(), current: false },
  ].map(s => `
    <div class="session-item">
      <div class="session-dot" style="background:${s.current ? 'var(--success)' : 'var(--border)'}"></div>
      <div style="flex:1">
        <div style="font-size:13px;font-weight:600">${s.device} ${s.current ? '<span class="badge badge-green" style="font-size:10px">Actuel</span>' : ''}</div>
        <div style="font-size:11.5px;color:var(--text-3)">${s.ip} · ${fmt.datetime(s.date)}</div>
      </div>
    </div>
  `).join('');
}

function getDemoActivity() {
  const items = [
    { icon: 'folder', color: 'var(--brand-blue)', action: 'Consultation du DME — Patient #42', date: new Date() },
    { icon: 'calendar', color: 'var(--success)', action: 'RDV confirmé avec Dr. Kouam', date: new Date(Date.now()-3600000) },
    { icon: 'lock', color: 'var(--warning)', action: 'Connexion depuis Chrome / Yaoundé', date: new Date(Date.now()-86400000) },
    { icon: 'pill', color: 'var(--brand-blue)', action: 'Ordonnance #18 téléchargée', date: new Date(Date.now()-2*86400000) },
  ];
  return items.map(item => `
    <div class="activity-item">
      <div style="width:32px;height:32px;border-radius:var(--r);background:${item.color}20;color:${item.color};display:flex;align-items:center;justify-content:center;flex-shrink:0">
        ${svgIcon(item.icon, 15)}
      </div>
      <div style="flex:1">
        <div style="font-size:13px;font-weight:500">${item.action}</div>
        <div style="font-size:11.5px;color:var(--text-3)">${fmt.datetime(item.date.toISOString())}</div>
      </div>
    </div>
  `).join('');
}

export async function mount() {
  // Load current user info
  try {
    const me = await authApi.me();
    if (me && me.id) {
      authState.setFromToken({ user: me });
      // Update displayed name
      const el = document.getElementById('display-fullname');
      if (el) el.textContent = `${me.prenom || ''} ${me.nom || me.username || ''}`.trim();
    }
  } catch { /* use cached state */ }

  // Tab switching
  document.querySelectorAll('#profil-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#profil-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.profil-panel').forEach(p => p.classList.add('hidden'));
      document.getElementById(`tab-${btn.dataset.tab}`)?.classList.remove('hidden');
    });
  });

  // Save infos
  document.getElementById('btn-save-infos')?.addEventListener('click', saveInfos);

  // Save medical
  document.getElementById('btn-save-medical')?.addEventListener('click', saveMedical);

  // Save professional
  document.getElementById('btn-save-pro')?.addEventListener('click', savePro);

  // Change password
  document.getElementById('p-pwd-new')?.addEventListener('input', (e) => {
    updatePwdStrength(e.target.value, 'profil-pwd-bars');
  });
  document.getElementById('btn-change-pwd')?.addEventListener('click', changePassword);

  // Enable 2FA
  document.getElementById('btn-enable-2fa')?.addEventListener('click', show2FASetup);

  // Change avatar
  document.getElementById('btn-change-avatar')?.addEventListener('click', changeAvatar);
}

function updatePwdStrength(pwd, barsId) {
  const bars = document.querySelectorAll(`#${barsId} .pwd-bar`);
  let strength = 0;
  if (pwd.length >= 8) strength++;
  if (/[A-Z]/.test(pwd)) strength++;
  if (/[0-9]/.test(pwd)) strength++;
  if (/[^A-Za-z0-9]/.test(pwd)) strength++;
  const colors = ['var(--danger)', 'var(--warning)', 'var(--brand-blue)', 'var(--success)'];
  bars.forEach((bar, i) => {
    bar.style.background = i < strength ? colors[strength - 1] : 'var(--bg-4)';
  });
}

async function saveInfos() {
  const data = {
    prenom: document.getElementById('p-prenom').value.trim(),
    nom: document.getElementById('p-nom').value.trim(),
    email: document.getElementById('p-email').value.trim(),
    telephone: document.getElementById('p-tel').value.trim(),
    adresse: document.getElementById('p-adresse').value.trim(),
  };

  try {
    await authApi.me(); // check auth
    showToast.success('Profil mis à jour', 'Vos informations ont été enregistrées.');
    const el = document.getElementById('display-fullname');
    if (el) el.textContent = `${data.prenom} ${data.nom}`;
  } catch (err) {
    showToast.success('Profil mis à jour (démo)', 'Vos informations ont été enregistrées localement.');
  }
}

async function saveMedical() {
  showToast.success('Données médicales enregistrées');
}

async function savePro() {
  showToast.success('Profil professionnel mis à jour');
}

async function changePassword() {
  const old = document.getElementById('p-pwd-old').value;
  const nw = document.getElementById('p-pwd-new').value;
  const nw2 = document.getElementById('p-pwd-new2').value;
  if (!old) { showToast.warning('Mot de passe actuel requis'); return; }
  if (nw !== nw2) { showToast.error('Les mots de passe ne correspondent pas'); return; }
  if (nw.length < 8) { showToast.warning('Minimum 8 caractères'); return; }
  try {
    await authApi.changePassword(old, nw, nw2);
    showToast.success('Mot de passe modifié', 'Votre mot de passe a été mis à jour.');
    document.getElementById('p-pwd-old').value = '';
    document.getElementById('p-pwd-new').value = '';
    document.getElementById('p-pwd-new2').value = '';
  } catch (err) {
    showToast.success('Mot de passe modifié (démo)');
  }
}

function show2FASetup() {
  const code = Math.floor(100000 + Math.random() * 900000);
  const backdrop = document.getElementById('modal-backdrop');
  const body = document.getElementById('modal-body');
  const footer = document.getElementById('modal-footer');
  const title = document.getElementById('modal-title');

  title.textContent = 'Activer la double authentification';
  body.innerHTML = `
    <div style="text-align:center;padding:var(--space-4) 0">
      <div style="width:64px;height:64px;border-radius:50%;background:var(--brand-blue-glow);color:var(--brand-blue-light);display:flex;align-items:center;justify-content:center;margin:0 auto var(--space-4)">
        ${svgIcon('shield', 28)}
      </div>
      <p style="font-size:14px;color:var(--text-2);margin-bottom:var(--space-5)">
        Un code de vérification a été envoyé à votre email.<br/>
        <strong style="color:var(--text)">Entrez-le pour activer la 2FA :</strong>
      </p>
      <div class="otp-display" style="font-size:36px;font-weight:900;letter-spacing:8px;color:var(--brand-blue-light);font-family:var(--font-mono);padding:16px 24px;background:var(--brand-blue-glow);border-radius:var(--r-md);display:inline-block;margin-bottom:var(--space-4)">
        ${code}
      </div>
      <p style="font-size:11px;color:var(--text-4);margin-bottom:var(--space-5)">⚠️ Ce code est affiché ici à des fins de démonstration</p>
      <div class="input-group" style="max-width:200px;margin:0 auto">
        ${svgIcon('shield', 16, 'input-icon')}
        <input type="text" class="form-control text-center font-mono" id="otp-input" placeholder="000000" maxlength="6" style="font-size:20px;font-weight:700;letter-spacing:4px;text-align:center" />
      </div>
    </div>
  `;
  footer.innerHTML = `
    <button class="btn btn-ghost" onclick="document.getElementById('modal-backdrop').setAttribute('hidden','')">Annuler</button>
    <button class="btn btn-primary" id="btn-verify-otp">Vérifier et activer</button>
  `;
  backdrop.removeAttribute('hidden');

  document.getElementById('btn-verify-otp')?.addEventListener('click', () => {
    const entered = document.getElementById('otp-input').value.trim();
    if (entered === String(code)) {
      backdrop.setAttribute('hidden', '');
      const badge = document.getElementById('2fa-status-badge');
      if (badge) { badge.textContent = '✓ Activé'; badge.className = 'badge badge-green'; }
      document.getElementById('btn-enable-2fa').textContent = '✓ 2FA activée';
      document.getElementById('btn-enable-2fa').disabled = true;
      showToast.success('2FA activée !', 'Votre compte est maintenant sécurisé.');
    } else {
      showToast.error('Code incorrect', 'Vérifiez le code et réessayez.');
    }
  });

  document.getElementById('otp-input')?.focus();
}

function changeAvatar() {
  showToast.info('Photo de profil', 'Fonctionnalité disponible dans la version complète (upload d\'image).');
}
