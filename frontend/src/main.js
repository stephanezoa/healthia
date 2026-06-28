// ─── Main Entry Point ───
import './css/main.css';
import { initRouter } from './js/router.js';

// Register PWA Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// Boot
initRouter();

// closeModal global helper
window.closeModal = function() {
  document.getElementById('modal-backdrop')?.setAttribute('hidden', '');
};
