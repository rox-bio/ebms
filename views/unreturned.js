import { ensureAppShell } from '../components/shell.js';
import { apiCall } from '../api.js';
import { showToast } from '../components/toast.js';

export async function renderUnreturned(outlet) {
  ensureAppShell();

  outlet.innerHTML = `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-extrabold font-display text-[var(--text)]">Unreturned Equipment</h1>
          <p class="text-sm text-[var(--text-muted)]">Sorted by most overdue (Asia/Manila time). Daily automated emails run at 8:00 AM.</p>
        </div>
        <div class="flex items-center gap-2">
          <select id="unret-div-filter" class="ebms-input !w-auto !min-h-[40px] text-xs">
            <option value="">All Divisions</option>
          </select>
        </div>
      </div>

      <div id="unret-list" class="space-y-3">
        <div class="concave-card p-6 text-sm text-[var(--text-muted)]">Loading unreturned equipment...</div>
      </div>
    </div>
  `;

  let allItems = [];
  const listEl = document.getElementById('unret-list');
  const filterEl = document.getElementById('unret-div-filter');

  function renderList() {
    const div = filterEl.value;
    const filtered = div ? allItems.filter((i) => i.division === div) : allItems;

    if (!filtered.length) {
      listEl.innerHTML = `
        <div class="concave-card p-8 text-center">
          <p class="text-base font-bold text-[var(--text)]">No unreturned equipment</p>
          <p class="text-xs text-[var(--text-muted)] mt-1">All borrowed items have been returned or match no filter.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered
      .map((item) => {
        const isOverdue = item.days_past_due > 0;
        const isDueToday = item.days_past_due === 0;
        const badge = isOverdue
          ? `<span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-brand-red-600 text-white">Past due by ${item.days_past_due} day${item.days_past_due === 1 ? '' : 's'}</span>`
          : isDueToday
          ? `<span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500 text-white">Due today</span>`
          : `<span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-600/15 text-emerald-700 dark:text-emerald-300">Due in ${Math.abs(item.days_past_due)} day(s)</span>`;

        return `
          <div class="concave-card p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div class="flex items-start gap-4 min-w-0">
              <img src="${item.photo_url || './favicon.svg'}" alt="${item.description}" class="w-16 h-16 rounded-md object-cover border border-[var(--border)] shrink-0 bg-slate-100" />
              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-display font-bold text-sm sm:text-base text-[var(--text)]">${item.equipment_no} — ${item.description}</span>
                  ${badge}
                </div>
                <p class="text-xs sm:text-sm text-[var(--text)]">
                  <strong>Borrower:</strong> ${item.borrower_name} · ${item.borrower_contact} · ${item.borrower_email}
                </p>
                <p class="text-xs text-[var(--text-muted)]">
                  ${[item.division, item.unit_program].filter(Boolean).join(' / ')} · Borrowed: ${new Date(item.borrowed_at).toLocaleString()} · Due: <strong>${item.due_date}</strong>
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <button type="button" data-send-txn="${item.txn_id}" class="btn-ebms btn-danger !min-h-[40px] text-xs w-full sm:w-auto">
                Send reminder now
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-send-txn]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const txnId = btn.dataset.sendTxn;
        btn.disabled = true;
        btn.textContent = 'Sending...';
        try {
          await apiCall('sendReminderNow', { txn_id: txnId });
          showToast('Reminder email sent', 'success');
          btn.textContent = 'Sent';
        } catch (err) {
          showToast(err.message || 'Failed to send reminder', 'error');
          btn.disabled = false;
          btn.textContent = 'Send reminder now';
        }
      });
    });
  }

  try {
    const res = await apiCall('listUnreturned');
    allItems = res.items || [];
    const divisions = [...new Set(allItems.map((i) => i.division).filter(Boolean))];
    divisions.forEach((d) => {
      const opt = document.createElement('option');
      opt.value = d;
      opt.textContent = d;
      filterEl.appendChild(opt);
    });
    filterEl.addEventListener('change', renderList);
    renderList();
  } catch (err) {
    showToast(err.message || 'Failed to load unreturned list', 'error');
  }
}
