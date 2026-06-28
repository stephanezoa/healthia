// ─── Auth State Manager ───
const USER_KEY = 'medicare_user';

export const authState = {
  user: null,

  load() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      this.user = raw ? JSON.parse(raw) : null;
    } catch { this.user = null; }
    return this;
  },

  save(user) {
    this.user = user;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  clear() {
    this.user = null;
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  },

  isLoggedIn() {
    return !!localStorage.getItem('access_token');
  },

  getRole() {
    return this.user?.role || null;
  },

  can(...roles) {
    const r = this.getRole();
    if (!r) return false;
    return roles.map(x => x.toUpperCase()).includes(r.toUpperCase());
  },

  isAdmin() { return this.can('ADMIN', 'SUPER_ADMIN'); },
  isMedecin() { return this.can('MEDECIN'); },
  isPatient() { return this.can('PATIENT'); },
  isInfirmier() { return this.can('INFIRMIER'); },
  isPharmacien() { return this.can('PHARMACIEN'); },

  getRoleBadge() {
    const labels = {
      MEDECIN: { label: 'Médecin', cls: 'role-medecin' },
      PATIENT: { label: 'Patient', cls: 'role-patient' },
      ADMIN: { label: 'Admin', cls: 'role-admin' },
      SUPER_ADMIN: { label: 'Super Admin', cls: 'role-admin' },
      INFIRMIER: { label: 'Infirmier', cls: 'role-infirmier' },
      PHARMACIEN: { label: 'Pharmacien', cls: 'role-pharmacien' },
    };
    const r = this.getRole()?.toUpperCase();
    return labels[r] || { label: r || 'Inconnu', cls: 'badge-gray' };
  },

  initials() {
    const u = this.user;
    if (!u) return '?';
    const name = u.nom || u.name || u.email || '';
    return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  },

  displayName() {
    const u = this.user;
    if (!u) return '';
    return u.prenom ? `${u.prenom} ${u.nom || ''}`.trim() : (u.name || u.email || '');
  }
};
