import { ensureAppShell } from '../components/shell.js';
import { apiCall } from '../api.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function renderBorrowers(outlet) {
  ensureAppShell();

  outlet.innerHTML = `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-extrabold font-display text-[var(--text)]">Borrowers</h1>
          <p class="text-sm text-[var(--text-muted)]">Client profiles and complete Borrow &amp; Return history</p>
        </div>
        <input id="brw-search" type="search" class="ebms-input sm:max-w-xs" placeholder="Search name, email, division..." />
      </div>

      <div id="brw-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div class="concave-card p-6 text-sm text-[var(--text-muted)]">Loading borrowers...</div>
      </div>
    </div>
  `;

  let borrowers = [];
  const grid = document.getElementById('brw-grid');
  const search = document.getElementById('brw-search');

  function renderGrid() {
    const q = search.value.trim().toLowerCase();
    const filtered = borrowers.filter((b) =>
      !q ||
      [b.full_name, b.email, b.division, b.unit_program, b.contact_no]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q))
    );

    if (!filtered.length) {
      grid.innerHTML = `<div class="concave-card p-8 col-span-full text-center text-sm text-[var(--text-muted)]">No borrowers found.</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map(
        (b) => `
      <button type="button" data-brw-id="${b.borrower_id}"
        class="concave-card concave-card-interactive p-5 text-left space-y-2">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h3 class="font-display font-bold text-base text-[var(--text)]">${b.full_name}</h3>
            <p class="text-xs text-[var(--text-muted)]">${b.division || '—'} ${b.unit_program ? '· ' + b.unit_program : ''}</p>
          </div>
          ${
            b.open_borrows > 0
              ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">${b.open_borrows} open</span>`
              : `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">Clear</span>`
          }
        </div>
        <div class="text-xs text-[var(--text-muted)] space-y-0.5">
          <div>${b.contact_no}</div>
          <div class="truncate">${b.email}</div>
        </div>
        <div class="pt-2 border-t border-[var(--border)] text-xs font-semibold text-brand-blue-600 dark:text-brand-blue-300">
          ${b.total_borrows} total transaction(s) →
        </div>
      </button>
    `
      )
      .join('');

    grid.querySelectorAll('[data-brw-id]').forEach((btn) => {
      btn.addEventListener('click', () => openBorrowerProfile(btn.dataset.brwId));
    });
  }

  try {
    const res = await apiCall('listBorrowers');
    borrowers = res.items || [];
    search.addEventListener('input', renderGrid);
    renderGrid();
  } catch (err) {
    showToast(err.message || 'Failed to load borrowers', 'error');
  }
}

async function openBorrowerProfile(borrowerId) {
  const { bodyEl } = openModal({
    title: 'Borrower Profile',
    maxWidth: 'max-w-xl',
    contentHtml: `<div class="p-6 text-sm text-[var(--text-muted)]">Loading history...</div>`,
  });

  try {
    const { borrower, history } = await apiCall('getBorrower', { borrower_id: borrowerId });
    bodyEl.innerHTML = `
      <div class="space-y-5">
        <div class="rounded-md bg-[var(--surface-sunken)] border border-[var(--border)] p-4 space-y-1">
          <h3 class="font-display font-bold text-lg text-[var(--text)]">${borrower.full_name}</h3>
          <p class="text-xs text-[var(--text-muted)]">${borrower.division} ${borrower.unit_program ? '· ' + borrower.unit_program : ''}</p>
          <p class="text-xs text-[var(--text)]">${borrower.contact_no} · ${borrower.email}</p>
        </div>

        <div>
          <h4 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">Borrow &amp; Return History</h4>
          ${
            history.length
              ? `<ol class="relative border-l-2 border-[var(--border)] ml-2 space-y-4">
                  ${history
                    .map(
                      (h) => `
                    <li class="ml-4">
                      <span class="absolute -left-[7px] w-3 h-3 rounded-full ${h.status === 'Open' ? 'bg-amber-500' : 'bg-emerald-500'}"></span>
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-bold text-sm text-[var(--text)]">${h.equipment_no} — ${h.equipment_description}</span>
                        <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${h.status === 'Open' ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}">${h.status}</span>
                      </div>
                      <p class="text-xs text-[var(--text-muted)] mt-0.5">${h.purpose}</p>
                      <p class="text-[11px] text-[var(--text-muted)] mt-0.5">
                        Borrowed: ${new Date(h.borrowed_at).toLocaleString()} · Due: ${h.due_date}
                        ${h.returned_at ? ` · Returned: ${new Date(h.returned_at).toLocaleString()} (Received by ${h.received_by})` : ''}
                      </p>
                    </li>
                  `
                    )
                    .join('')}
                </ol>`
              : `<p class="text-xs text-[var(--text-muted)]">No transactions recorded yet.</p>`
          }
        </div>
      </div>
    `;
  } catch (err) {
    bodyEl.innerHTML = `<p class="text-sm text-brand-red-600">${err.message || 'Unable to load borrower'}</p>`;
  }
}
