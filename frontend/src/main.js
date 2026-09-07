// ─── Main Entry Point ───
import './css/main.css';
import { initRouter } from './js/router.js';
import { initPWA } from './js/pwa.js';

// Init PWA logic
initPWA();

// Boot
initRouter();

// closeModal global helper
window.closeModal = function() {
  document.getElementById('modal-backdrop')?.setAttribute('hidden', '');
};
