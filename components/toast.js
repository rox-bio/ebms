import { animate } from 'motion';

let containerEl = null;

function ensureContainer() {
  if (containerEl && document.body.contains(containerEl)) return containerEl;
  containerEl = document.createElement('div');
  containerEl.id = 'ebms-toast-container';
  containerEl.className =
    'fixed top-4 right-4 z-[90] flex flex-col gap-2.5 w-[min(92vw,380px)] pointer-events-none safe-pt';
  containerEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(containerEl);
  return containerEl;
}

const STYLES = {
  success: {
    border: 'border-emerald-500/40',
    bar: 'bg-emerald-500',
    iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    icon: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`,
  },
  error: {
    border: 'border-brand-red-600/45',
    bar: 'bg-brand-red-600',
    iconBg: 'bg-brand-red-600/15 text-brand-red-600',
    icon: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>`,
  },
  warning: {
    border: 'border-amber-500/45',
    bar: 'bg-amber-500',
    iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    icon: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
  },
  info: {
    border: 'border-brand-blue-600/40',
    bar: 'bg-brand-blue-600',
    iconBg: 'bg-brand-blue-600/15 text-brand-blue-600 dark:text-brand-blue-300',
    icon: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
  },
};

export function showToast(message, type = 'info', options = {}) {
  const { duration = 4200, actionLabel = '', onAction = null } = options;
  const root = ensureContainer();
  const cfg = STYLES[type] || STYLES.info;

  const toast = document.createElement('div');
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.className = `pointer-events-auto relative overflow-hidden rounded-md border ${cfg.border} bg-[var(--surface-raised)] shadow-xl px-4 py-3 flex items-start gap-3`;
  toast.innerHTML = `
    <div class="shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${cfg.iconBg}">${cfg.icon}</div>
    <div class="flex-1 min-w-0 text-sm">
      <p class="font-medium text-[var(--text)] leading-snug break-words"></p>
      ${actionLabel ? `<button type="button" class="mt-1.5 text-xs font-bold text-brand-blue-600 dark:text-brand-blue-300 hover:underline toast-action-btn"></button>` : ''}
    </div>
    <button type="button" aria-label="Dismiss notification" class="shrink-0 p-1 rounded-sm text-[var(--text-muted)] hover:text-[var(--text)] toast-close-btn">
      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
    </button>
    <div class="absolute bottom-0 left-0 h-1 ${cfg.bar} toast-bar" style="width:100%"></div>
  `;

  toast.querySelector('p').textContent = message;
  if (actionLabel) {
    const btn = toast.querySelector('.toast-action-btn');
    btn.textContent = actionLabel;
    btn.addEventListener('click', () => {
      if (onAction) onAction();
      dismiss();
    });
  }

  root.appendChild(toast);

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced) {
    animate(
      toast,
      { opacity: [0, 1], transform: ['translateX(28px) scale(0.96)', 'translateX(0) scale(1)'] },
      { duration: 0.28, easing: [0.2, 0.8, 0.2, 1] }
    );
  }

  let remaining = duration;
  let start = performance.now();
  let rafId = null;
  let paused = false;
  const bar = toast.querySelector('.toast-bar');

  function dismiss() {
    if (rafId) cancelAnimationFrame(rafId);
    if (!toast.parentNode) return;
    if (prefersReduced) {
      toast.remove();
      return;
    }
    animate(
      toast,
      { opacity: [1, 0], transform: ['translateX(0)', 'translateX(24px)'] },
      { duration: 0.18 }
    ).finished.then(() => toast.remove());
  }

  function tick(now) {
    if (!paused) {
      const elapsed = now - start;
      const pct = Math.max(0, 1 - elapsed / remaining);
      bar.style.width = `${pct * 100}%`;
      if (elapsed >= remaining) {
        dismiss();
        return;
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  if (duration > 0) {
    rafId = requestAnimationFrame(tick);
    toast.addEventListener('mouseenter', () => {
      paused = true;
      remaining = Math.max(200, remaining - (performance.now() - start));
    });
    toast.addEventListener('mouseleave', () => {
      paused = false;
      start = performance.now();
    });
  } else {
    bar.style.display = 'none';
  }

  // Swipe to dismiss on touch devices
  let touchStartX = 0;
  toast.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  toast.addEventListener('touchend', (e) => {
    if (e.changedTouches[0].clientX - touchStartX > 65) dismiss();
  }, { passive: true });

  toast.querySelector('.toast-close-btn').addEventListener('click', dismiss);
  return { dismiss };
}
