import { registerSW } from 'virtual:pwa-register';
import { showToast } from './toast.js';

export function initPWA() {
  // Register the auto-generated service worker
  const updateSW = registerSW({
    onNeedRefresh() {
      // Show an update banner using our Toast system
      showToast.info(
        'Mise à jour disponible',
        'Une nouvelle version de Healthia est prête. Cliquez pour actualiser.',
        {
          duration: 0, // Infinite duration until clicked
          onClick: () => {
            updateSW(true);
          }
        }
      );
    },
    onOfflineReady() {
      console.log('App is ready to work offline');
    },
  });

  // Handle Offline / Online status
  window.addEventListener('offline', () => {
    document.getElementById('offline-banner')?.classList.remove('hidden');
    showToast.warning('Hors ligne', 'Connexion internet perdue. Mode restreint.');
  });

  window.addEventListener('online', () => {
    document.getElementById('offline-banner')?.classList.add('hidden');
    showToast.success('Connecté', 'Connexion internet rétablie.');
  });

  // PWA Install Prompt handling
  let deferredPrompt;
  const installBtn = document.getElementById('btn-install-pwa');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    // Show the install button if it exists
    if (installBtn) {
      installBtn.classList.remove('hidden');
      
      installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        installBtn.classList.add('hidden');
        
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        
        if (outcome === 'accepted') {
          console.log('User accepted the PWA install');
        } else {
          console.log('User dismissed the PWA install');
        }
        deferredPrompt = null;
      });
    }
  });

  window.addEventListener('appinstalled', () => {
    console.log('Healthia installed successfully');
    if (installBtn) {
      installBtn.classList.add('hidden');
    }
    deferredPrompt = null;
  });
}
