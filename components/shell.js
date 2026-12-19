import { APP_CONFIG } from '../config.js';
import { getState, setState, clearSession } from '../state.js';
import { apiCall } from '../api.js';
import { currentRoute, navigate } from '../router.js';
import { mountExpandingSearch } from './searchbar.js';
import { showToast } from './toast.js';
import { mountTricolorAbstract } from '../effects/abstract.js';
import { mountTricolorRibbon } from '../effects/ribbon.js';

const NAV_ITEMS = [
  {
    path: '/dashboard',
    label: 'Dashboard',
    icon: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/></svg>`,
  },
  {
    path: '/library',
    label: 'Library',
    icon: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>`,
  },
  {
    path: '/borrow-return',
    label: 'Borrow / Return',
    icon: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg>`,
  },
  {
    path: '/borrowers',
    label: 'Borrowers',
    icon: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a4 4 0 00-5-3.87M9 20H4v-2a4 4 0 015-3.87m6-4.13a4 4 0 11-8 0 4 4 0 018 0zm6 2a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`,
  },
  {
    path: '/unreturned',
    label: 'Unreturned',
    icon: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
  },
];

let shellMounted = false;
let cleanupEffects = [];

export function ensureAppShell() {
  const root = document.getElementById('app');
  if (shellMounted && document.getElementById('route-outlet')) {
    updateActiveNav();
    return;
  }

  const { user, theme, installPrompt } = getState();
  const isDemo = !APP_CONFIG.getApiUrl();

  root.innerHTML = `
    <div class="min-h-screen flex flex-col md:flex-row relative overflow-x-hidden">
      <!-- Desktop Side Rail -->
      <aside class="hidden md:flex md:flex-col w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface-raised)] z-20 p-4 justify-between">
        <div>
          <div class="flex items-center gap-3 px-2 py-3 mb-6">
            <img src="./favicon.svg" alt="EBMS Logo" class="w-9 h-9 rounded-md shadow-sm" />
            <div class="min-w-0">
              <div class="font-display font-extrabold text-base tracking-tight text-[var(--text)]">EBMS</div>
              <div class="text-[11px] text-[var(--text-muted)] truncate">${isDemo ? 'Demo Mode' : 'Live Workspace'}</div>
            </div>
          </div>
          <nav class="space-y-1.5" aria-label="Primary navigation">
            ${NAV_ITEMS.map(
              (item) => `
              <a href="#${item.path}" data-nav="${item.path}"
                class="nav-link flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-sunken)] hover:text-[var(--text)] transition-colors min-h-[44px]">
                ${item.icon}
                <span>${item.label}</span>
              </a>
            `
            ).join('')}
          </nav>
        </div>

        <div class="space-y-2 pt-4 border-t border-[var(--border)]">
          <a href="#/settings" data-nav="/settings"
            class="nav-link flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-sunken)] hover:text-[var(--text)] min-h-[44px]">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            <span>Settings</span>
          </a>
        </div>
      </aside>

      <!-- Main Column -->
      <div class="flex-1 flex flex-col min-w-0 relative z-10 pb-20 md:pb-6">
        <header class="sticky top-0 z-30 glass-panel border-b px-4 sm:px-6 py-3 safe-pt">
          <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <img src="./favicon.svg" alt="EBMS" class="w-8 h-8 rounded-md md:hidden" />
              <div class="min-w-0">
                <p class="text-xs text-[var(--text-muted)]">Welcome back,</p>
                <p class="text-sm sm:text-base font-bold font-display text-[var(--text)] truncate shell-user-name">${user?.fullName || 'Staff'}</p>
              </div>
            </div>

            <div class="w-full sm:w-80 lg:w-96 order-3 sm:order-2" id="shell-global-search"></div>

            <div class="flex items-center gap-2 order-2 sm:order-3">
              <button type="button" id="shell-install-btn" class="${installPrompt ? '' : 'hidden'} btn-ebms btn-accent !px-3 text-xs">
                Install App
              </button>
              <button type="button" id="shell-theme-btn" class="btn-ebms btn-ghost !px-2.5" aria-label="Toggle dark mode" title="Toggle theme">
                ${theme === 'dark' ? '☀️' : '🌙'}
              </button>
              <button type="button" id="shell-logout-btn" class="btn-ebms btn-ghost !px-3 text-xs">
                Logout
              </button>
            </div>
          </div>
        </header>

        <main id="route-outlet" class="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 relative z-10"></main>
      </div>

      <!-- Mobile Bottom Tab Bar -->
      <nav class="md:hidden fixed bottom-0 inset-x-0 z-30 glass-panel border-t flex items-center justify-around px-1 py-1.5 safe-pb" aria-label="Mobile navigation">
        ${NAV_ITEMS.map(
          (item) => `
          <a href="#${item.path}" data-nav="${item.path}"
            class="nav-link flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-md text-[11px] font-semibold text-[var(--text-muted)] min-w-[56px] min-h-[44px]">
            ${item.icon}
            <span class="truncate max-w-[64px]">${item.label.split(' ')[0]}</span>
          </a>
        `
        ).join('')}
      </nav>
    </div>
  `;

  shellMounted = true;

  // Mount global expanding search -> smart routing on Borrow/Return
  mountExpandingSearch(document.getElementById('shell-global-search'), {
    placeholder: 'Quick scan or search equipment...',
    onSelectEquipment: (equipmentNo) => {
      navigate(`/borrow-return?eq=${encodeURIComponent(equipmentNo)}`);
    },
  });

  document.getElementById('shell-theme-btn').addEventListener('click', () => {
    const next = getState().theme === 'dark' ? 'light' : 'dark';
    setState({ theme: next });
    document.getElementById('shell-theme-btn').textContent = next === 'dark' ? '☀️' : '🌙';
  });

  document.getElementById('shell-logout-btn').addEventListener('click', async () => {
    try {
      await apiCall('logout');
    } catch {}
    clearSession();
    shellMounted = false;
    cleanupEffects.forEach((fn) => fn());
    cleanupEffects = [];
    navigate('/login');
    showToast('Signed out', 'info');
  });

  document.getElementById('shell-install-btn').addEventListener('click', async () => {
    const prompt = getState().installPrompt;
    if (!prompt) return;
    prompt.prompt();
    await prompt.userChoice;
    setState({ installPrompt: null });
    document.getElementById('shell-install-btn').classList.add('hidden');
  });

  // Mount tricolor decorative effects
  cleanupEffects.push(mountTricolorAbstract(root));
  cleanupEffects.push(mountTricolorRibbon(root));

  updateActiveNav();
}

export function unmountAppShell() {
  shellMounted = false;
  cleanupEffects.forEach((fn) => fn());
  cleanupEffects = [];
}

function updateActiveNav() {
  const { path } = currentRoute();
  document.querySelectorAll('.nav-link').forEach((el) => {
    const active = el.dataset.nav === path;
    el.classList.toggle('bg-brand-blue-600/12', active);
    el.classList.toggle('text-brand-blue-600', active);
    el.classList.toggle('dark:text-brand-blue-300', active);
  });
}
