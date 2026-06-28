// ─── Hash Router ───
import { authState } from './auth.js';
import { svgIcon } from './utils.js';
import { notifService, initNotifButton, startNotifSimulator } from './notifications.js';

// Lazy page loaders
const pages = {
  login:     () => import('../pages/login.js'),
  register:  () => import('../pages/register.js'),
  dashboard: () => import('../pages/dashboard.js'),
  dme:       () => import('../pages/dme.js'),
  rdv:       () => import('../pages/rdv.js'),
  carte:     () => import('../pages/carte.js'),
  ia:        () => import('../pages/ia.js'),
  pharmacie: () => import('../pages/pharmacie.js'),
  paiement:  () => import('../pages/paiement.js'),
  admin:     () => import('../pages/admin.js'),
  profil:    () => import('../pages/profil.js'),
  urgence:   () => import('../pages/urgence.js'),
  patients:  () => import('../pages/patients.js'),
};

// Pages accessible WITHOUT authentication
const PUBLIC_PAGES = ['login', 'register'];

// Role-based access control
const PAGE_ROLES = {
  dashboard: ['ALL'],
  dme:       ['MEDECIN', 'PATIENT', 'ADMIN', 'SUPER_ADMIN', 'INFIRMIER'],
  rdv:       ['ALL'],
  carte:     ['ADMIN', 'SUPER_ADMIN', 'MEDECIN', 'INFIRMIER'],
  ia:        ['MEDECIN', 'ADMIN', 'SUPER_ADMIN', 'INFIRMIER'],
  pharmacie: ['PHARMACIEN', 'MEDECIN', 'ADMIN', 'SUPER_ADMIN'],
  paiement:  ['ALL'],
  admin:     ['ADMIN', 'SUPER_ADMIN'],
  profil:    ['ALL'],
  urgence:   ['MEDECIN', 'INFIRMIER', 'ADMIN', 'SUPER_ADMIN'],
  patients:  ['MEDECIN', 'INFIRMIER', 'ADMIN', 'SUPER_ADMIN'],
};

// Nav config per role
function getNavItems(role) {
  const r = (role || '').toUpperCase();
  const all = [
    { key: 'dashboard', label: 'Tableau de bord', icon: 'home', roles: ['ALL'] },
    { key: 'patients', label: 'Patients', icon: 'users', roles: ['MEDECIN', 'INFIRMIER', 'ADMIN', 'SUPER_ADMIN'] },
    { key: 'dme', label: 'Dossier Médical', icon: 'folder', roles: ['MEDECIN', 'PATIENT', 'ADMIN', 'SUPER_ADMIN', 'INFIRMIER'] },
    { key: 'rdv', label: 'Rendez-vous', icon: 'calendar', roles: ['ALL'] },
    { key: 'urgence', label: 'Mode Urgence', icon: 'alert_triangle', roles: ['MEDECIN', 'INFIRMIER', 'ADMIN', 'SUPER_ADMIN'], danger: true },
    { key: 'carte', label: 'Carte NFC', icon: 'nfc', roles: ['ADMIN', 'SUPER_ADMIN', 'MEDECIN', 'INFIRMIER'] },
    { key: 'ia', label: 'Assistance IA', icon: 'brain', roles: ['MEDECIN', 'ADMIN', 'SUPER_ADMIN', 'INFIRMIER'] },
    { key: 'pharmacie', label: 'Pharmacie', icon: 'pill', roles: ['PHARMACIEN', 'MEDECIN', 'ADMIN', 'SUPER_ADMIN'] },
    { key: 'paiement', label: 'Paiement', icon: 'dollar', roles: ['ALL'] },
    { key: 'admin', label: 'Administration', icon: 'settings', roles: ['ADMIN', 'SUPER_ADMIN'] },
  ];
  return all.filter(item => item.roles.includes('ALL') || item.roles.includes(r));
}

// Bottom nav items (max 5 per role)
const bottomNavKeys = ['dashboard', 'patients', 'dme', 'rdv', 'urgence', 'pharmacie', 'paiement'];

let currentPage = '';

function parsePath() {
  const hash = window.location.hash.replace('#/', '') || 'dashboard';
  const [page, ...params] = hash.split('/');
  return { page: page || 'dashboard', params };
}

async function navigate(path) {
  const isAuth = authState.isLoggedIn();
  const isPublic = PUBLIC_PAGES.includes(path);

  // Redirect to login if not authenticated and not on public page
  if (!isAuth && !isPublic) {
    window.location.hash = '#/login';
    return;
  }

  // Redirect to dashboard if already logged in and on a public page
  if (isAuth && isPublic) {
    window.location.hash = '#/dashboard';
    return;
  }

  // Role-based access check
  if (isAuth && PAGE_ROLES[path]) {
    const role = authState.getRole()?.toUpperCase();
    const allowed = PAGE_ROLES[path];
    if (!allowed.includes('ALL') && !allowed.includes(role)) {
      window.location.hash = '#/dashboard';
      return;
    }
  }

  const container = document.getElementById('page-container');
  const { page, params } = parsePath();

  currentPage = page;
  updateNavActive(page);

  // Show shell based on auth
  const sidebar = document.getElementById('sidebar');
  const topbar = document.getElementById('topbar');
  const bottomNav = document.getElementById('bottom-nav');

  if (isAuth) {
    sidebar.style.display = '';
    topbar.style.display = '';
    bottomNav.style.display = '';
    buildSidebar();
    buildBottomNav();
    buildSidebarFooter();

    // Show/hide topbar emergency button for medical roles
    const urgenceBtn = document.getElementById('topbar-urgence-btn');
    if (urgenceBtn) {
      const role = authState.getRole()?.toUpperCase();
      const isMedical = ['MEDECIN', 'INFIRMIER', 'ADMIN', 'SUPER_ADMIN'].includes(role);
      urgenceBtn.style.display = isMedical ? 'block' : 'none';
    }

    // Set topbar avatar initials
    const topbarAvatar = document.getElementById('topbar-avatar');
    if (topbarAvatar) {
      topbarAvatar.textContent = authState.initials();
    }
  } else {
    sidebar.style.display = 'none';
    topbar.style.display = 'none';
    bottomNav.style.display = 'none';
  }

  // Skeleton while loading
  container.innerHTML = `<div class="stagger">${skeletonPage()}</div>`;

  // Unknown page → 404
  if (!pages[page] && page !== 'login') {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon" style="background:var(--surface-2);font-size:32px;font-weight:800;color:var(--text-3)">
          404
        </div>
        <div>
          <div class="empty-title">Page introuvable</div>
          <div class="empty-subtitle">La page « ${page} » n'existe pas.</div>
        </div>
        <button class="btn btn-primary" onclick="window.location.hash='#/dashboard'">
          Retour à l'accueil
        </button>
      </div>
    `;
    return;
  }

  try {
    const loader = pages[page] || pages.dashboard;
    const mod = await loader();
    const html = await mod.render(params);
    container.innerHTML = `<div class="page-enter">${html}</div>`;

    // Run page's mount function after render
    if (mod.mount) {
      requestAnimationFrame(() => mod.mount(params));
    }
  } catch (err) {
    console.error('Router error:', err);
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon" style="background:var(--danger-bg);color:var(--danger)">
          ${svgIcon('alert_triangle', 28)}
        </div>
        <div>
          <div class="empty-title">Erreur de chargement</div>
          <div class="empty-subtitle">${err.message}</div>
        </div>
        <button class="btn btn-primary" onclick="window.location.hash='#/dashboard'">
          Retour à l'accueil
        </button>
      </div>
    `;
  }
}

function skeletonPage() {
  return `
    <div>
      <div class="skeleton" style="height:24px;width:200px;margin-bottom:8px;border-radius:8px"></div>
      <div class="skeleton" style="height:14px;width:300px;margin-bottom:32px;border-radius:6px"></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px">
        ${Array.from({length:4},()=>`<div class="skeleton" style="height:120px;border-radius:14px"></div>`).join('')}
      </div>
      <div class="skeleton" style="height:200px;border-radius:14px;margin-top:16px"></div>
    </div>
  `;
}

function buildSidebar() {
  const nav = document.getElementById('sidebar-nav');
  if (!nav) return;
  const items = getNavItems(authState.getRole());
  const current = parsePath().page;

  nav.innerHTML = `
    <li class="nav-section">Navigation</li>
    ${items.map(item => `
      <li>
        <a href="#/${item.key}" class="nav-item ${current === item.key ? 'active' : ''}${item.danger ? ' nav-item-danger' : ''}" data-page="${item.key}">
          <span class="nav-icon">${svgIcon(item.icon, 18)}</span>
          <span>${item.label}</span>
          ${item.key === 'urgence' ? `<span style="width:6px;height:6px;border-radius:50%;background:var(--danger);display:inline-block;margin-left:auto;animation:pulse 1.5s infinite"></span>` : ''}
        </a>
      </li>
    `).join('')}
    <li class="nav-section" style="margin-top:auto">Compte</li>
    <li>
      <a href="#/profil" class="nav-item ${current === 'profil' ? 'active' : ''}" data-page="profil">
        <span class="nav-icon">${svgIcon('users', 18)}</span>
        <span>Mon Profil</span>
      </a>
    </li>
  `;
}

function buildSidebarFooter() {
  const footer = document.getElementById('sidebar-footer');
  if (!footer) return;
  const badge = authState.getRoleBadge();
  footer.innerHTML = `
    <div class="user-card" id="logout-btn">
      <div class="avatar">${authState.initials()}</div>
      <div class="user-info">
        <div class="user-name truncate">${authState.displayName() || 'Utilisateur'}</div>
        <div class="user-role">
          <span class="badge ${badge.cls}" style="font-size:10px;padding:2px 6px">${badge.label}</span>
        </div>
      </div>
      <div style="color:var(--text-4)">${svgIcon('logout', 14)}</div>
    </div>
  `;

  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    const { auth } = await import('./api.js');
    const { token } = await import('./api.js');
    try { await auth.logout(); } catch {}
    token.clear();
    authState.clear();
    window.location.hash = '#/login';
  });
}

function buildBottomNav() {
  const list = document.getElementById('bottom-nav-list');
  if (!list) return;
  const navItems = getNavItems(authState.getRole());
  const visible = navItems.filter(i => bottomNavKeys.includes(i.key)).slice(0, 5);
  const current = parsePath().page;

  list.innerHTML = visible.map(item => `
    <li>
      <button class="bnav-btn ${current === item.key ? 'active' : ''}" data-page="${item.key}" onclick="window.location.hash='#/${item.key}'">
        <span class="bnav-icon">${svgIcon(item.icon, 22)}</span>
        <span>${item.label.split(' ')[0]}</span>
      </button>
    </li>
  `).join('');
}

function updateNavActive(page) {
  document.querySelectorAll('[data-page]').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });
}

export function initRouter() {
  // Init auth state
  authState.load();

  // Init notification service
  notifService.init();

  // Handle hash changes
  window.addEventListener('hashchange', () => {
    const { page } = parsePath();
    navigate(page);
  });

  // Mobile sidebar toggle
  document.getElementById('menu-toggle')?.addEventListener('click', toggleMobileSidebar);
  document.getElementById('sidebar-overlay')?.addEventListener('click', closeMobileSidebar);

  // Close modal on backdrop click
  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) document.getElementById('modal-backdrop').setAttribute('hidden', '');
  });
  document.getElementById('modal-close')?.addEventListener('click', () => {
    document.getElementById('modal-backdrop').setAttribute('hidden', '');
  });

  // Init notification button (after DOM is ready)
  setTimeout(() => {
    initNotifButton();
    if (authState.isLoggedIn()) startNotifSimulator();
  }, 500);

  // Initial navigation
  const { page } = parsePath();
  navigate(page);
}

function toggleMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  const isOpen = sidebar.classList.contains('open');
  if (isOpen) {
    closeMobileSidebar();
  } else {
    sidebar.classList.add('open');
    overlay.removeAttribute('hidden');
    requestAnimationFrame(() => overlay.classList.add('visible'));
  }
}

function closeMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  sidebar.classList.remove('open');
  overlay.classList.remove('visible');
  setTimeout(() => overlay.setAttribute('hidden', ''), 350);
}

export { navigate };
