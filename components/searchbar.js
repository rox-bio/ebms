import { getState } from '../state.js';
import { openQrScanner } from './qr-scanner.js';
import { renderStatusTag } from './status-tag.js';

export function mountExpandingSearch(container, { onSelectEquipment, placeholder = 'Search Equipment No., Serial, Brand...' } = {}) {
  container.innerHTML = `
    <div class="relative w-full" role="search">
      <div class="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-1.5 shadow-sm focus-within:border-brand-blue-600 focus-within:ring-2 focus-within:ring-brand-blue-600/20 transition-all">
        <span class="pl-2.5 text-[var(--text-muted)]">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z"/></svg>
        </span>
        <input
          type="text"
          class="search-input flex-1 bg-transparent border-0 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none min-h-[40px]"
          placeholder="${placeholder}"
          aria-label="Search equipment"
          aria-expanded="false"
          autocomplete="off"
        />
        <button type="button" class="search-qr-btn btn-ebms btn-primary !min-h-[40px] !px-3.5 text-xs" title="Scan QR Code">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 7V5a2 2 0 012-2h2m10 0h2a2 2 0 012 2v2m0 10v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2M7 7h3v3H7V7zm7 0h3v3h-3V7zm-7 7h3v3H7v-3zm7 3h3v-3h-3v3z"/></svg>
          <span class="hidden sm:inline">Scan QR</span>
        </button>
      </div>
      <div class="search-results hidden absolute left-0 right-0 mt-2 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] shadow-2xl max-h-80 overflow-y-auto z-40" role="listbox"></div>
    </div>
  `;

  const input = container.querySelector('.search-input');
  const resultsEl = container.querySelector('.search-results');
  const qrBtn = container.querySelector('.search-qr-btn');
  let activeIndex = -1;
  let currentMatches = [];

  function renderResults(q) {
    const query = q.trim().toLowerCase();
    if (!query) {
      resultsEl.classList.add('hidden');
      input.setAttribute('aria-expanded', 'false');
      return;
    }

    const { equipment } = getState();
    currentMatches = equipment
      .filter((e) =>
        [e.equipment_no, e.serial_no, e.brand, e.description]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(query))
      )
      .slice(0, 10);

    activeIndex = -1;
    input.setAttribute('aria-expanded', 'true');
    resultsEl.classList.remove('hidden');

    if (!currentMatches.length) {
      resultsEl.innerHTML = `
        <div class="p-4 text-sm text-[var(--text-muted)] flex items-center justify-between gap-2">
          <span>No cached match for "<strong>${query}</strong>".</span>
          <button type="button" class="search-server-lookup text-xs font-bold text-brand-blue-600 hover:underline">Check server</button>
        </div>
      `;
      resultsEl.querySelector('.search-server-lookup').addEventListener('click', () => {
        resultsEl.classList.add('hidden');
        onSelectEquipment(q.trim());
      });
      return;
    }

    resultsEl.innerHTML = currentMatches
      .map(
        (eq, idx) => `
      <button type="button" role="option" data-idx="${idx}"
        class="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--surface-sunken)] border-b last:border-b-0 border-[var(--border)] transition-colors">
        <div class="min-w-0">
          <div class="font-semibold text-sm text-[var(--text)] truncate">${eq.equipment_no} — ${eq.description}</div>
          <div class="text-xs text-[var(--text-muted)] truncate">${[eq.brand, eq.model, eq.serial_no].filter(Boolean).join(' · ')}</div>
        </div>
        ${renderStatusTag(eq.status, eq.is_overdue)}
      </button>
    `
      )
      .join('');

    resultsEl.querySelectorAll('[role="option"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const eq = currentMatches[Number(btn.dataset.idx)];
        resultsEl.classList.add('hidden');
        onSelectEquipment(eq.equipment_no);
      });
    });
  }

  input.addEventListener('input', () => renderResults(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      resultsEl.classList.add('hidden');
      input.blur();
      return;
    }
    if (e.key === 'ArrowDown' && currentMatches.length) {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % currentMatches.length;
      updateActiveOption();
    } else if (e.key === 'ArrowUp' && currentMatches.length) {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + currentMatches.length) % currentMatches.length;
      updateActiveOption();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && currentMatches[activeIndex]) {
        resultsEl.classList.add('hidden');
        onSelectEquipment(currentMatches[activeIndex].equipment_no);
      } else if (input.value.trim()) {
        resultsEl.classList.add('hidden');
        onSelectEquipment(input.value.trim());
      }
    }
  });

  function updateActiveOption() {
    resultsEl.querySelectorAll('[role="option"]').forEach((el, i) => {
      el.classList.toggle('bg-[var(--surface-sunken)]', i === activeIndex);
    });
  }

  qrBtn.addEventListener('click', () => {
    openQrScanner({
      onDetected: (code) => {
        input.value = code;
        onSelectEquipment(code);
      },
    });
  });

  document.addEventListener('click', (e) => {
    if (!container.contains(e.target)) {
      resultsEl.classList.add('hidden');
    }
  });
}
