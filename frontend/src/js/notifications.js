// ─── Notification System — Tous les rôles ───
import { svgIcon } from './utils.js';
import { notifApi } from './api.js';

const STORAGE_KEY = 'medicare_notifications';
const UNREAD_KEY = 'medicare_notif_unread';

let notifications = [];

export const notifService = {
  async init() {
    try {
      const result = await notifApi.getAll();
      const apiNotifs = result.notifications || [];
      notifications = apiNotifs.map(n => ({
        id: n.id,
        type: n.type,
        icon: this.getIconForType(n.type),
        color: this.getColorForType(n.type),
        title: n.titre,
        body: n.message,
        time: n.created_at,
        read: n.lu,
        link: n.link || '#/dashboard'
      }));
      this.save();
    } catch (e) {
      console.warn('Failed to load notifications from API, falling back to local storage', e);
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try { notifications = JSON.parse(stored); } catch { notifications = []; }
      }
    }
    this.updateBadge();
    
    // Start polling every 3 minutes
    setInterval(() => this.init(), 180000);
  },

  getIconForType(type) {
    switch (type) {
      case 'alerte_ia': return 'brain';
      case 'alerte_dme': return 'alert_triangle';
      case 'stock_rupture':
      case 'stock_faible': return 'pill';
      case 'rappel_rdv': return 'calendar';
      default: return 'bell';
    }
  },
  
  getColorForType(type) {
    switch (type) {
      case 'alerte_ia': return 'var(--brand-blue)';
      case 'alerte_dme': return 'var(--danger)';
      case 'stock_rupture': return 'var(--danger)';
      case 'stock_faible': return 'var(--warning)';
      case 'rappel_rdv': return 'var(--success)';
      default: return 'var(--text-color)';
    }
  },

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  },

  getAll() { return notifications; },

  getUnreadCount() {
    return notifications.filter(n => !n.read).length;
  },

  markRead(id) {
    const n = notifications.find(n => n.id === id);
    if (n) { n.read = true; this.save(); this.updateBadge(); }
  },

  markAllRead() {
    notifications.forEach(n => n.read = true);
    this.save();
    this.updateBadge();
  },

  addNotification(notif) {
    notifications.unshift({ id: Date.now(), ...notif, read: false, time: new Date().toISOString() });
    this.save();
    this.updateBadge();
    this.showPushBanner(notif);
  },

  updateBadge() {
    const count = this.getUnreadCount();
    const badge = document.getElementById('notif-badge');
    const dot = document.getElementById('notif-dot');
    if (badge) {
      badge.textContent = count > 9 ? '9+' : count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    }
    if (dot) {
      dot.style.display = count > 0 ? 'block' : 'none';
    }
  },

  showPushBanner(notif) {
    // Show an in-app toast-style banner
    import('./toast.js').then(({ showToast }) => {
      showToast.info(notif.title, notif.body);
    });
  },
};

export function buildNotifDropdown() {
  const all = notifService.getAll();
  const unread = notifService.getUnreadCount();

  return `
    <div class="notif-dropdown" id="notif-dropdown">
      <div class="notif-dropdown-header">
        <div style="font-size:14px;font-weight:700">Notifications</div>
        <div style="display:flex;gap:var(--space-2);align-items:center">
          ${unread > 0 ? `<span class="badge" style="background:rgba(220,38,38,0.15);color:#FCA5A5">${unread} non lues</span>` : ''}
          ${unread > 0 ? `<button class="btn-chip" id="notif-mark-all">Tout lire</button>` : ''}
        </div>
      </div>
      <div class="notif-list" id="notif-list">
        ${all.length === 0
          ? `<div class="notif-empty">Aucune notification</div>`
          : all.slice(0, 8).map(n => renderNotifItem(n)).join('')
        }
      </div>
      <div class="notif-dropdown-footer">
        <a href="#/dashboard" class="btn-chip" onclick="document.getElementById('notif-dropdown')?.classList.add('hidden')">
          Voir toutes les notifications
        </a>
      </div>
    </div>
  `;
}

function renderNotifItem(n) {
  const timeAgo = getTimeAgo(n.time);
  return `
    <div class="notif-item ${n.read ? '' : 'unread'}" data-notif-id="${n.id}" onclick="handleNotifClick(${n.id}, '${n.link || '#/dashboard'}')">
      <div class="notif-icon" style="background:${n.color}20;color:${n.color}">
        ${svgIcon(n.icon, 16)}
      </div>
      <div class="notif-content">
        <div class="notif-title">${n.title}</div>
        <div class="notif-body">${n.body}</div>
        <div class="notif-time">${timeAgo}</div>
      </div>
      ${!n.read ? `<div class="notif-unread-dot"></div>` : ''}
    </div>
  `;
}

function getTimeAgo(isoString) {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `il y a ${days}j`;
  if (hours > 0) return `il y a ${hours}h`;
  if (mins > 0) return `il y a ${mins}min`;
  return 'à l\'instant';
}

export function initNotifButton() {
  const btn = document.getElementById('notif-btn');
  if (!btn) return;

  // Build dropdown once
  let dropdown = null;

  btn.addEventListener('click', (e) => {
    e.stopPropagation();

    if (!dropdown) {
      const wrap = document.getElementById('notif-wrap');
      if (!wrap) return;
      wrap.insertAdjacentHTML('beforeend', buildNotifDropdown());
      dropdown = document.getElementById('notif-dropdown');

      document.getElementById('notif-mark-all')?.addEventListener('click', (e) => {
        e.stopPropagation();
        notifService.markAllRead();
        // Refresh dropdown content
        const list = document.getElementById('notif-list');
        if (list) list.innerHTML = notifService.getAll().slice(0, 8).map(renderNotifItem).join('');
        const header = document.querySelector('.notif-dropdown-header');
        // remove the unread badge
        header?.querySelectorAll('.badge, #notif-mark-all').forEach(el => el.remove());
      });
    } else {
      dropdown.classList.toggle('hidden');
    }
  });

  // Close on outside click
  document.addEventListener('click', (e) => {
    if (dropdown && !dropdown.contains(e.target) && e.target !== btn) {
      dropdown.classList.add('hidden');
    }
  });

  // Global handler for notif click
  window.handleNotifClick = (id, link) => {
    notifService.markRead(id);
    // Update item in DOM
    const item = document.querySelector(`.notif-item[data-notif-id="${id}"]`);
    if (item) {
      item.classList.remove('unread');
      item.querySelector('.notif-unread-dot')?.remove();
    }
    notifService.updateBadge();
    if (link && link !== '#') window.location.hash = link.replace('#', '');
    dropdown?.classList.add('hidden');
  };
}

// Removed simulator
