import './styles/app.css';
import 'flowbite';
import { registerSW } from 'virtual:pwa-register';
import { registerRoute, initRouter } from './router.js';
import { setState } from './state.js';
import { showToast } from './components/toast.js';
import { renderLogin } from './views/login.js';
import { renderOtp } from './views/otp.js';
import { renderDashboard } from './views/dashboard.js';
import { renderLibrary } from './views/library.js';
import { renderBorrowReturn } from './views/borrow-return.js';
import { renderBorrowers } from './views/borrowers.js';
import { renderUnreturned } from './views/unreturned.js';
import { renderSettings } from './views/settings.js';

// Register routes
registerRoute('/login', renderLogin);
registerRoute('/otp', renderOtp);
registerRoute('/dashboard', renderDashboard);
registerRoute('/library', renderLibrary);
registerRoute('/borrow-return', renderBorrowReturn);
registerRoute('/borrowers', renderBorrowers);
registerRoute('/unreturned', renderUnreturned);
registerRoute('/settings', renderSettings);

// Capture PWA install prompt
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  setState({ installPrompt: e });
  const btn = document.getElementById('shell-install-btn');
  if (btn) btn.classList.remove('hidden');
});

// Register Service Worker with update toast
const updateSW = registerSW({
  onNeedRefresh() {
    setState({ swUpdateAvailable: true });
    showToast('Update available — Reload to get the latest version.', 'info', {
      duration: 0,
      actionLabel: 'Reload',
      onAction: () => updateSW(true),
    });
  },
  onOfflineReady() {
    showToast('App shell ready for offline viewing.', 'success');
  },
});

initRouter();
