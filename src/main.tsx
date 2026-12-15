import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if ('serviceWorker' in navigator) {
  let hasController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hasController) {
      hasController = true;
      return;
    }
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });
}

registerSW({
  immediate: true,
  onRegisteredSW(swUrl, registration) {
    if (!registration) return;

    const checkForUpdate = async () => {
      if (registration.installing) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      try {
        const response = await fetch(swUrl, {
          cache: 'no-store',
          headers: {
            'cache-control': 'no-cache',
          },
        });
        if (response.status === 200) {
          await registration.update();
        }
      } catch {
        // Ignore transient offline or network errors during update checks
      }
    };

    void checkForUpdate();
    window.setInterval(() => {
      void checkForUpdate();
    }, 10 * 60 * 1000);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate();
      }
    });
    window.addEventListener('focus', () => {
      void checkForUpdate();
    });
    window.addEventListener('online', () => {
      void checkForUpdate();
    });
  },
});

createRoot(document.getElementById('root')!).render(<App />);
