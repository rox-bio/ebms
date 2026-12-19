import { ensureAppShell } from '../components/shell.js';
import { mountExpandingSearch } from '../components/searchbar.js';
import { openModal } from '../components/modal.js';
import { mountSignaturePad } from '../components/signature.js';
import { showToast } from '../components/toast.js';
import { apiCall } from '../api.js';
import { getState, setState } from '../state.js';

function formatReadableDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export async function renderBorrowReturn(outlet, query) {
  ensureAppShell();

  outlet.innerHTML = `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-extrabold font-display text-[var(--text)]">Borrow / Return</h1>
        <p class="text-sm text-[var(--text-muted)]">Scan a QR code or search equipment to automatically open Quick Borrow or Quick Return.</p>
      </div>

      <div class="concave-card p-5 sm:p-6 space-y-4">
        <div id="br-search-host"></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[var(--text-muted)]">
          <div class="rounded-md bg-emerald-500/10 border border-emerald-500/25 p-3">
            <strong class="text-emerald-700 dark:text-emerald-300">Available item</strong> → Opens <strong>Quick Borrow</strong> form with borrower details &amp; signature.
          </div>
          <div class="rounded-md bg-amber-500/10 border border-amber-500/25 p-3">
            <strong class="text-amber-700 dark:text-amber-300">Borrowed item</strong> → Opens <strong>Quick Return</strong> form with current borrower info &amp; receiver signature.
          </div>
        </div>
      </div>

      <div class="space-y-3">
        <h2 class="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">Quick Select Equipment</h2>
        <div id="br-quick-list" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"></div>
      </div>
    </div>
  `;

  try {
    const boot = await apiCall('getBootstrap');
    setState({ equipment: boot.equipment, counts: boot.counts });
  } catch {}

  mountExpandingSearch(document.getElementById('br-search-host'), {
    placeholder: 'Search Equipment No., Serial, Brand, Description...',
    onSelectEquipment: (no) => routeEquipmentAction(no, renderQuickList),
  });

  function renderQuickList() {
    const listEl = document.getElementById('br-quick-list');
    if (!listEl) return;
    const { equipment } = getState();
    listEl.innerHTML = equipment
      .map(
        (eq) => `
      <button type="button" data-route-eq="${eq.equipment_no}"
        class="concave-card concave-card-interactive p-3.5 flex items-center gap-3 text-left">
        <img src="${eq.photo_url || './favicon.svg'}" alt="${eq.description}" class="w-14 h-14 rounded-md object-cover border border-[var(--border)] shrink-0" />
        <div class="min-w-0 flex-1">
          <div class="text-xs font-extrabold text-brand-blue-600 dark:text-brand-blue-300">${eq.equipment_no}</div>
          <div class="text-sm font-bold text-[var(--text)] truncate">${eq.description}</div>
          <div class="text-xs text-[var(--text-muted)]">${eq.status === 'Available' ? 'Tap to Borrow' : 'Tap to Return'}</div>
        </div>
      </button>
    `
      )
      .join('');

    listEl.querySelectorAll('[data-route-eq]').forEach((btn) => {
      btn.addEventListener('click', () => routeEquipmentAction(btn.dataset.routeEq, renderQuickList));
    });
  }

  renderQuickList();

  const eqParam = query && query.get('eq');
  if (eqParam) {
    routeEquipmentAction(eqParam, renderQuickList);
  }
}

async function routeEquipmentAction(equipmentNo, onDone) {
  try {
    const data = await apiCall('getEquipment', { equipment_no: equipmentNo });
    if (data.equipment.status === 'Available') {
      openQuickBorrowModal(data.equipment, onDone);
    } else {
      openQuickReturnModal(data, onDone);
    }
  } catch (err) {
    showToast(err.message || 'Equipment not registered', 'error');
  }
}

async function openQuickBorrowModal(equipment, onDone) {
  let borrowers = [];
  try {
    borrowers = (await apiCall('listBorrowers')).items || [];
  } catch {}

  const todayStr = new Date().toISOString().slice(0, 10);
  const nowDisplay = new Date().toLocaleString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  let sigCtrl = null;
  const { bodyEl, close } = openModal({
    title: `Quick Borrow — ${equipment.equipment_no}`,
    maxWidth: 'max-w-2xl',
    onClose: () => sigCtrl?.destroy(),
    contentHtml: `
      <form id="quick-borrow-form" class="space-y-4">
        <div class="flex items-center gap-3.5 p-3 rounded-md bg-[var(--surface-sunken)] border border-[var(--border)]">
          <img src="${equipment.photo_url || './favicon.svg'}" alt="${equipment.description}" class="w-14 h-14 rounded-md object-cover shrink-0" />
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-brand-blue-600">${equipment.equipment_no}</div>
            <div class="text-sm font-bold text-[var(--text)] truncate">${equipment.description}</div>
            <div class="text-xs text-[var(--text-muted)]">${[equipment.brand, equipment.model].filter(Boolean).join(' · ')}</div>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Autocomplete Existing Borrower (optional)</label>
          <input type="text" list="borrower-datalist" id="qb-autocomplete" class="ebms-input !min-h-[38px] text-xs" placeholder="Type name or email to pre-fill..." />
          <datalist id="borrower-datalist">
            ${borrowers.map((b) => `<option value="${b.email}">${b.full_name} — ${b.division}</option>`).join('')}
          </datalist>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-6 gap-3">
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold mb-1">First Name <span class="text-brand-red-600">*</span></label>
            <input name="first_name" required class="ebms-input" />
          </div>
          <div class="sm:col-span-1">
            <label class="block text-xs font-semibold mb-1">M.I.</label>
            <input name="middle_initial" maxlength="4" class="ebms-input" />
          </div>
          <div class="sm:col-span-3">
            <label class="block text-xs font-semibold mb-1">Last Name <span class="text-brand-red-600">*</span></label>
            <input name="last_name" required class="ebms-input" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold mb-1">Contact No. <span class="text-brand-red-600">*</span></label>
            <input name="contact_no" type="tel" required class="ebms-input" placeholder="09XX-XXX-XXXX" />
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">Email <span class="text-brand-red-600">*</span></label>
            <input name="email" type="email" required class="ebms-input" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold mb-1">Division <span class="text-brand-red-600">*</span></label>
            <input name="division" required class="ebms-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">Unit / Program</label>
            <input name="unit_program" class="ebms-input" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold mb-1">Purpose <span class="text-brand-red-600">*</span></label>
          <input name="purpose" required class="ebms-input" placeholder="Activity or event purpose" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold mb-1">Borrowed Date &amp; Time</label>
            <input type="text" readonly class="ebms-input" value="${nowDisplay}" />
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">Date of Return <span class="text-brand-red-600">*</span></label>
            <input name="due_date" type="date" required min="${todayStr}" value="${todayStr}" class="ebms-input" />
            <p class="qb-due-readable text-[11px] text-brand-blue-600 dark:text-brand-blue-300 mt-1 font-semibold">${formatReadableDate(todayStr)}</p>
          </div>
        </div>

        <div id="qb-sig-host"></div>

        <div class="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <button type="button" class="btn-ebms btn-ghost qb-cancel">Cancel</button>
          <button type="submit" class="btn-ebms btn-primary qb-submit">Confirm Borrow</button>
        </div>
      </form>
    `,
  });

  sigCtrl = mountSignaturePad(bodyEl.querySelector('#qb-sig-host'), {
    label: 'Borrower Signature',
    required: true,
  });

  bodyEl.querySelector('.qb-cancel').addEventListener('click', close);

  const dueInput = bodyEl.querySelector('[name="due_date"]');
  dueInput.addEventListener('change', () => {
    bodyEl.querySelector('.qb-due-readable').textContent = formatReadableDate(dueInput.value);
  });

  bodyEl.querySelector('#qb-autocomplete').addEventListener('change', (e) => {
    const val = e.target.value.trim().toLowerCase();
    const match = borrowers.find(
      (b) => b.email.toLowerCase() === val || b.full_name.toLowerCase() === val
    );
    if (!match) return;
    bodyEl.querySelector('[name="first_name"]').value = match.first_name || '';
    bodyEl.querySelector('[name="middle_initial"]').value = match.middle_initial || '';
    bodyEl.querySelector('[name="last_name"]').value = match.last_name || '';
    bodyEl.querySelector('[name="contact_no"]').value = match.contact_no || '';
    bodyEl.querySelector('[name="email"]').value = match.email || '';
    bodyEl.querySelector('[name="division"]').value = match.division || '';
    bodyEl.querySelector('[name="unit_program"]').value = match.unit_program || '';
  });

  bodyEl.querySelector('#quick-borrow-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!sigCtrl.validate()) return;
    const fd = new FormData(e.target);
    const btn = bodyEl.querySelector('.qb-submit');
    btn.disabled = true;
    btn.textContent = 'Processing...';

    try {
      await apiCall('borrowEquipment', {
        equipment_no: equipment.equipment_no,
        first_name: fd.get('first_name').trim(),
        middle_initial: fd.get('middle_initial').trim(),
        last_name: fd.get('last_name').trim(),
        contact_no: fd.get('contact_no').trim(),
        email: fd.get('email').trim(),
        division: fd.get('division').trim(),
        unit_program: fd.get('unit_program').trim(),
        purpose: fd.get('purpose').trim(),
        due_date: fd.get('due_date'),
        signature_base64: sigCtrl.toDataUrl(),
      });
      const boot = await apiCall('getBootstrap');
      setState({ equipment: boot.equipment, counts: boot.counts });
      showToast(`${equipment.equipment_no} checked out`, 'success');
      close();
      if (onDone) onDone();
    } catch (err) {
      showToast(err.message || 'Borrow failed', 'error');
      btn.disabled = false;
      btn.textContent = 'Confirm Borrow';
    }
  });
}

function openQuickReturnModal(data, onDone) {
  const { equipment, currentTransaction, currentBorrower } = data;
  const { user } = getState();
  const isOverdue = currentTransaction && currentTransaction.days_past_due > 0;
  const nowDisplay = new Date().toLocaleString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  let sigCtrl = null;
  const { bodyEl, close } = openModal({
    title: `Quick Return — ${equipment.equipment_no}`,
    maxWidth: 'max-w-xl',
    onClose: () => sigCtrl?.destroy(),
    contentHtml: `
      <form id="quick-return-form" class="space-y-4">
        <div class="flex items-center gap-3.5 p-3 rounded-md bg-[var(--surface-sunken)] border border-[var(--border)]">
          <img src="${equipment.photo_url || './favicon.svg'}" alt="${equipment.description}" class="w-14 h-14 rounded-md object-cover shrink-0" />
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-extrabold text-brand-blue-600">${equipment.equipment_no}</span>
              ${
                isOverdue
                  ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-red-600 text-white">Overdue by ${currentTransaction.days_past_due}d</span>`
                  : ''
              }
            </div>
            <div class="text-sm font-bold text-[var(--text)] truncate">${equipment.description}</div>
          </div>
        </div>

        ${
          currentBorrower
            ? `<div class="rounded-md border border-[var(--border)] p-3.5 text-xs space-y-1 bg-[var(--surface-raised)]">
                <div class="font-bold text-sm text-[var(--text)]">${currentBorrower.full_name}</div>
                <div class="text-[var(--text-muted)]">${currentBorrower.contact_no} · ${currentBorrower.email}</div>
                <div class="text-[var(--text-muted)]">${[currentBorrower.division, currentBorrower.unit_program].filter(Boolean).join(' / ')}</div>
                <div class="text-[var(--text-muted)]"><strong>Purpose:</strong> ${currentTransaction?.purpose || '—'}</div>
                <div class="text-[var(--text-muted)]"><strong>Borrowed:</strong> ${currentTransaction ? new Date(currentTransaction.borrowed_at).toLocaleString() : '—'} · <strong>Due:</strong> ${currentTransaction?.due_date || '—'}</div>
              </div>`
            : ''
        }

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold mb-1">Actual Date Return</label>
            <input type="text" readonly class="ebms-input" value="${nowDisplay}" />
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">Received By</label>
            <input type="text" readonly class="ebms-input" value="${user?.fullName || 'Staff'}" />
          </div>
        </div>

        <div id="qr-sig-host"></div>

        <div class="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <button type="button" class="btn-ebms btn-ghost qr-cancel">Cancel</button>
          <button type="submit" class="btn-ebms btn-primary qr-submit">Confirm Return</button>
        </div>
      </form>
    `,
  });

  sigCtrl = mountSignaturePad(bodyEl.querySelector('#qr-sig-host'), {
    label: 'Receiver Signature',
    required: true,
  });

  bodyEl.querySelector('.qr-cancel').addEventListener('click', close);

  bodyEl.querySelector('#quick-return-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!sigCtrl.validate()) return;
    const btn = bodyEl.querySelector('.qr-submit');
    btn.disabled = true;
    btn.textContent = 'Processing...';

    try {
      await apiCall('returnEquipment', {
        equipment_no: equipment.equipment_no,
        signature_base64: sigCtrl.toDataUrl(),
      });
      const boot = await apiCall('getBootstrap');
      setState({ equipment: boot.equipment, counts: boot.counts });
      showToast(`${equipment.equipment_no} returned & Available`, 'success');
      close();
      if (onDone) onDone();
    } catch (err) {
      showToast(err.message || 'Return failed', 'error');
      btn.disabled = false;
      btn.textContent = 'Confirm Return';
    }
  });
}
