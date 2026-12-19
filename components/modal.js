import { animate } from 'motion';

export function openModal({ title, contentHtml, maxWidth = 'max-w-xl', onMount = null, onClose = null }) {
  const triggerEl = document.activeElement;
  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  const overlay = document.createElement('div');
  overlay.className =
    'fixed inset-0 z-[70] ebms-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');

  const titleId = 'ebms-modal-title-' + Math.random().toString(36).slice(2, 8);
  overlay.setAttribute('aria-labelledby', titleId);

  overlay.innerHTML = `
    <div class="modal-panel w-full ${maxWidth} max-h-[94vh] sm:max-h-[90vh] flex flex-col bg-[var(--surface-raised)] border border-[var(--border)] rounded-t-xl sm:rounded-lg shadow-2xl overflow-hidden safe-pb">
      <div class="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border)] shrink-0">
        <h2 id="${titleId}" class="text-lg font-bold font-display text-[var(--text)] truncate"></h2>
        <button type="button" class="modal-close-btn p-2 rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-sunken)] hover:text-[var(--text)] min-w-[44px] min-h-[44px] flex items-center justify-center" aria-label="Close dialog">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>
      <div class="modal-body flex-1 overflow-y-auto px-5 py-4"></div>
    </div>
  `;

  overlay.querySelector(`#${titleId}`).textContent = title;
  const bodyEl = overlay.querySelector('.modal-body');
  if (typeof contentHtml === 'string') {
    bodyEl.innerHTML = contentHtml;
  } else if (contentHtml instanceof Node) {
    bodyEl.appendChild(contentHtml);
  }

  document.body.appendChild(overlay);

  const panel = overlay.querySelector('.modal-panel');
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced) {
    animate(overlay, { opacity: [0, 1] }, { duration: 0.2 });
    animate(
      panel,
      { opacity: [0, 1], transform: ['scale(0.95) translateY(14px)', 'scale(1) translateY(0)'] },
      { duration: 0.26, easing: [0.2, 0.8, 0.2, 1] }
    );
  }

  function close() {
    document.removeEventListener('keydown', onKeyDown);
    document.body.style.overflow = previousOverflow;
    if (typeof onClose === 'function') onClose();
    if (prefersReduced) {
      overlay.remove();
      if (triggerEl && typeof triggerEl.focus === 'function') triggerEl.focus();
      return;
    }
    animate(overlay, { opacity: [1, 0] }, { duration: 0.16 }).finished.then(() => {
      overlay.remove();
      if (triggerEl && typeof triggerEl.focus === 'function') triggerEl.focus();
    });
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = panel.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  document.addEventListener('keydown', onKeyDown);
  overlay.querySelector('.modal-close-btn').addEventListener('click', close);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  if (typeof onMount === 'function') {
    onMount({ overlay, bodyEl, close });
  }

  // Focus first input or close button
  setTimeout(() => {
    const firstInput = bodyEl.querySelector('input, select, textarea, button');
    if (firstInput) firstInput.focus();
  }, 50);

  return { overlay, bodyEl, close };
}
