import QRCode from 'qrcode';
import { animate } from 'motion';
import { ensureAppShell } from '../components/shell.js';
import { getState, setState } from '../state.js';
import { apiCall } from '../api.js';
import { renderStatusTag } from '../components/status-tag.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderProgressBar } from '../components/progress.js';

async function compressImageFile(file, maxEdge = 1280, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxEdge || height > maxEdge) {
          if (width >= height) {
            height = Math.round((height * maxEdge) / width);
            width = maxEdge;
          } else {
            width = Math.round((width * maxEdge) / height);
            height = maxEdge;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function renderLibrary(outlet, query) {
  ensureAppShell();

  outlet.innerHTML = `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-extrabold font-display text-[var(--text)]">Equipment Library</h1>
          <p class="text-sm text-[var(--text-muted)]">Browse, register, and generate QR labels for office equipment</p>
        </div>
        <button type="button" id="lib-register-btn" class="btn-ebms btn-primary text-xs sm:text-sm">
          + Register Equipment
        </button>
      </div>

      <!-- Filter + View Bar -->
      <div class="concave-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <input id="lib-search" type="search" class="ebms-input !min-h-[40px] sm:max-w-xs" placeholder="Filter by no., description, brand..." />
          <select id="lib-status" class="ebms-input !w-auto !min-h-[40px] text-xs">
            <option value="">All Status</option>
            <option value="Available">Available</option>
            <option value="Borrowed">Borrowed</option>
          </select>
          <select id="lib-brand" class="ebms-input !w-auto !min-h-[40px] text-xs">
            <option value="">All Brands</option>
          </select>
        </div>

        <div class="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface-sunken)] p-1" role="group" aria-label="Library view mode">
          <button type="button" data-view="thumbnail" class="lib-view-btn px-3 py-1.5 rounded-sm text-xs font-semibold">Thumbnail</button>
          <button type="button" data-view="card" class="lib-view-btn px-3 py-1.5 rounded-sm text-xs font-semibold">Card</button>
          <button type="button" data-view="swipe" class="lib-view-btn px-3 py-1.5 rounded-sm text-xs font-semibold">Swipe</button>
        </div>
      </div>

      <div id="lib-content">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${Array.from({ length: 6 })
            .map(() => `<div class="concave-card h-64 animate-pulse"></div>`)
            .join('')}
        </div>
      </div>
    </div>
  `;

  try {
    const boot = await apiCall('getBootstrap');
    setState({ equipment: boot.equipment, counts: boot.counts });
  } catch {}

  const searchEl = document.getElementById('lib-search');
  const statusEl = document.getElementById('lib-status');
  const brandEl = document.getElementById('lib-brand');
  const contentEl = document.getElementById('lib-content');

  const brands = [...new Set(getState().equipment.map((e) => e.brand).filter(Boolean))];
  brands.forEach((b) => {
    const opt = document.createElement('option');
    opt.value = b;
    opt.textContent = b;
    brandEl.appendChild(opt);
  });

  let swipeIdx = 0;

  function getFiltered() {
    const q = searchEl.value.trim().toLowerCase();
    const st = statusEl.value;
    const br = brandEl.value;
    return getState().equipment.filter((e) => {
      if (st && e.status !== st) return false;
      if (br && e.brand !== br) return false;
      if (q) {
        const match = [e.equipment_no, e.description, e.brand, e.model, e.serial_no]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }

  function updateViewButtons() {
    const view = getState().libraryView;
    document.querySelectorAll('.lib-view-btn').forEach((btn) => {
      const active = btn.dataset.view === view;
      btn.classList.toggle('bg-[var(--surface-raised)]', active);
      btn.classList.toggle('text-brand-blue-600', active);
      btn.classList.toggle('shadow-sm', active);
      btn.classList.toggle('text-[var(--text-muted)]', !active);
    });
  }

  function render() {
    updateViewButtons();
    const items = getFiltered();
    const view = getState().libraryView;

    if (!items.length) {
      contentEl.innerHTML = `
        <div class="concave-card p-10 text-center space-y-2">
          <p class="font-bold text-[var(--text)]">No matching equipment found</p>
          <p class="text-xs text-[var(--text-muted)]">Try clearing filters or register a new item.</p>
        </div>
      `;
      return;
    }

    if (view === 'thumbnail') {
      contentEl.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
          ${items
            .map(
              (eq) => `
            <button type="button" data-eq-detail="${eq.equipment_no}"
              class="concave-card concave-card-interactive overflow-hidden text-left group relative">
              <div class="aspect-square bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <img src="${eq.photo_url || './favicon.svg'}" alt="${eq.description}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              </div>
              <span class="absolute top-2.5 right-2.5 w-3.5 h-3.5 rounded-full ring-2 ring-white ${eq.is_overdue ? 'bg-brand-red-600' : eq.status === 'Borrowed' ? 'bg-amber-500' : 'bg-emerald-500'}" title="${eq.status}"></span>
              <div class="p-2.5">
                <div class="text-xs font-bold text-[var(--text)] truncate">${eq.equipment_no}</div>
                <div class="text-[11px] text-[var(--text-muted)] truncate">${eq.description}</div>
              </div>
            </button>
          `
            )
            .join('')}
        </div>
      `;
    } else if (view === 'card') {
      contentEl.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          ${items
            .map(
              (eq) => `
            <button type="button" data-eq-detail="${eq.equipment_no}"
              class="concave-card concave-card-interactive overflow-hidden text-left flex flex-col">
              <div class="h-44 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <img src="${eq.photo_url || './favicon.svg'}" alt="${eq.description}" class="w-full h-full object-cover" />
              </div>
              <div class="p-4 flex-1 flex flex-col justify-between gap-3 w-full">
                <div class="space-y-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-extrabold tracking-wide text-brand-blue-600 dark:text-brand-blue-300">${eq.equipment_no}</span>
                    ${renderStatusTag(eq.status, eq.is_overdue)}
                  </div>
                  <h3 class="font-display font-bold text-base text-[var(--text)] line-clamp-1">${eq.description}</h3>
                  <p class="text-xs text-[var(--text-muted)]">${[eq.brand, eq.model].filter(Boolean).join(' · ')}</p>
                </div>
              </div>
            </button>
          `
            )
            .join('')}
        </div>
      `;
    } else {
      // Card Swipe view
      if (swipeIdx >= items.length) swipeIdx = 0;
      if (swipeIdx < 0) swipeIdx = items.length - 1;
      const eq = items[swipeIdx];

      contentEl.innerHTML = `
        <div class="flex flex-col items-center gap-4 py-2">
          <div class="relative w-full max-w-md">
            <div id="swipe-card" class="concave-card overflow-hidden cursor-grab active:cursor-grabbing select-none touch-pan-y">
              <div class="h-56 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <img src="${eq.photo_url || './favicon.svg'}" alt="${eq.description}" class="w-full h-full object-cover pointer-events-none" />
              </div>
              <div class="p-5 space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-extrabold text-brand-blue-600 dark:text-brand-blue-300">${eq.equipment_no}</span>
                  ${renderStatusTag(eq.status, eq.is_overdue)}
                </div>
                <h3 class="font-display font-bold text-lg text-[var(--text)]">${eq.description}</h3>
                <p class="text-xs text-[var(--text-muted)]">${[eq.brand, eq.model, eq.serial_no].filter(Boolean).join(' · ')}</p>
                <div class="pt-2">
                  <button type="button" data-eq-detail="${eq.equipment_no}" class="btn-ebms btn-ghost !min-h-[38px] text-xs w-full">View Details &amp; QR</button>
                </div>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-4">
            <button type="button" id="swipe-prev" class="btn-ebms btn-ghost !px-4 text-xs">← Prev</button>
            <span class="text-xs font-semibold text-[var(--text-muted)]">${swipeIdx + 1} / ${items.length}</span>
            <button type="button" id="swipe-next" class="btn-ebms btn-ghost !px-4 text-xs">Next →</button>
          </div>
        </div>
      `;

      const card = document.getElementById('swipe-card');
      animate(card, { opacity: [0.5, 1], transform: ['scale(0.95)', 'scale(1)'] }, { duration: 0.24 });

      let startX = 0;
      let deltaX = 0;
      card.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        startX = e.clientX;
        card.setPointerCapture(e.pointerId);
      });
      card.addEventListener('pointermove', (e) => {
        if (!startX) return;
        deltaX = e.clientX - startX;
        card.style.transform = `translateX(${deltaX}px) rotate(${deltaX * 0.04}deg)`;
      });
      card.addEventListener('pointerup', () => {
        if (!startX) return;
        if (Math.abs(deltaX) > 75) {
          swipeIdx = deltaX < 0 ? swipeIdx + 1 : swipeIdx - 1;
          render();
        } else {
          animate(card, { transform: 'translateX(0px) rotate(0deg)' }, { duration: 0.22 });
        }
        startX = 0;
        deltaX = 0;
      });

      document.getElementById('swipe-prev').addEventListener('click', () => {
        swipeIdx--;
        render();
      });
      document.getElementById('swipe-next').addEventListener('click', () => {
        swipeIdx++;
        render();
      });
    }

    contentEl.querySelectorAll('[data-eq-detail]').forEach((el) => {
      el.addEventListener('click', () => openDetailsModal(el.dataset.eqDetail));
    });
  }

  document.querySelectorAll('.lib-view-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setState({ libraryView: btn.dataset.view });
      render();
    });
  });

  [searchEl, statusEl, brandEl].forEach((el) => el.addEventListener('input', render));

  document.getElementById('lib-register-btn').addEventListener('click', () => {
    openRegisterModal(() => render());
  });

  render();

  if (query && query.get('register') === '1') {
    openRegisterModal(() => render());
  }
}

function openRegisterModal(onSuccess) {
  let compressedBase64 = '';

  const { bodyEl, close } = openModal({
    title: 'Register Equipment',
    maxWidth: 'max-w-lg',
    contentHtml: `
      <form id="reg-eq-form" class="space-y-4">
        <div>
          <label class="block text-sm font-semibold mb-1">Equipment No. <span class="text-brand-red-600">*</span></label>
          <input name="equipment_no" required class="ebms-input" placeholder="e.g. EQ-2026-005" />
          <p class="reg-unique-msg text-xs mt-1 hidden"></p>
        </div>
        <div>
          <label class="block text-sm font-semibold mb-1">Description <span class="text-brand-red-600">*</span></label>
          <input name="description" required class="ebms-input" placeholder="e.g. Lenovo ThinkPad T14" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-sm font-semibold mb-1">Brand <span class="text-brand-red-600">*</span></label>
            <input name="brand" required class="ebms-input" placeholder="e.g. Lenovo" />
          </div>
          <div>
            <label class="block text-sm font-semibold mb-1">Model</label>
            <input name="model" class="ebms-input" placeholder="Optional" />
          </div>
        </div>
        <div>
          <label class="block text-sm font-semibold mb-1">Serial No.</label>
          <input name="serial_no" class="ebms-input" placeholder="Optional" />
        </div>
        <div>
          <label class="block text-sm font-semibold mb-1">Equipment Photo <span class="text-brand-red-600">*</span></label>
          <div class="flex flex-wrap gap-2">
            <label class="btn-ebms btn-ghost text-xs cursor-pointer">
              📷 Take Photo
              <input type="file" accept="image/*" capture="environment" class="sr-only reg-photo-input" />
            </label>
            <label class="btn-ebms btn-ghost text-xs cursor-pointer">
              📁 Upload Image
              <input type="file" accept="image/*" class="sr-only reg-photo-input" />
            </label>
          </div>
          <div class="reg-photo-progress hidden mt-2"></div>
          <img class="reg-photo-preview hidden mt-3 w-full max-h-48 object-cover rounded-md border border-[var(--border)]" alt="Equipment preview" />
        </div>

        <div class="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <button type="button" class="btn-ebms btn-ghost reg-cancel">Cancel</button>
          <button type="submit" class="btn-ebms btn-primary reg-submit">Register &amp; Generate QR</button>
        </div>
      </form>
    `,
  });

  bodyEl.querySelector('.reg-cancel').addEventListener('click', close);

  const eqNoInput = bodyEl.querySelector('[name="equipment_no"]');
  const uniqueMsg = bodyEl.querySelector('.reg-unique-msg');
  eqNoInput.addEventListener('blur', () => {
    const val = eqNoInput.value.trim().toLowerCase();
    if (!val) return;
    const exists = getState().equipment.some((e) => e.equipment_no.toLowerCase() === val);
    uniqueMsg.classList.toggle('hidden', !exists);
    if (exists) {
      uniqueMsg.textContent = 'Equipment No. already exists in the library.';
      uniqueMsg.className = 'reg-unique-msg text-xs mt-1 text-brand-red-600 font-semibold';
    }
  });

  bodyEl.querySelectorAll('.reg-photo-input').forEach((input) => {
    input.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const prog = bodyEl.querySelector('.reg-photo-progress');
      prog.classList.remove('hidden');
      prog.innerHTML = renderProgressBar(40, 100);
      try {
        compressedBase64 = await compressImageFile(file, 1280, 0.8);
        prog.innerHTML = renderProgressBar(100, 100, 'bg-emerald-500');
        const preview = bodyEl.querySelector('.reg-photo-preview');
        preview.src = compressedBase64;
        preview.classList.remove('hidden');
      } catch (err) {
        showToast(err.message || 'Could not process image', 'error');
      }
    });
  });

  bodyEl.querySelector('#reg-eq-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!compressedBase64) {
      showToast('Please take or upload an equipment photo', 'warning');
      return;
    }
    const fd = new FormData(e.target);
    const submitBtn = bodyEl.querySelector('.reg-submit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    try {
      const res = await apiCall('registerEquipment', {
        equipment_no: fd.get('equipment_no').trim(),
        description: fd.get('description').trim(),
        brand: fd.get('brand').trim(),
        model: fd.get('model').trim(),
        serial_no: fd.get('serial_no').trim(),
        photo_base64: compressedBase64,
      });
      setState({ equipment: [res.equipment, ...getState().equipment] });
      showToast(`${res.equipment.equipment_no} registered as Available`, 'success');
      close();
      onSuccess();
      openDetailsModal(res.equipment.equipment_no);
    } catch (err) {
      showToast(err.message || 'Registration failed', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Register & Generate QR';
    }
  });
}

export async function openDetailsModal(equipmentNo) {
  const { bodyEl } = openModal({
    title: `Equipment — ${equipmentNo}`,
    maxWidth: 'max-w-2xl',
    contentHtml: `<div class="p-6 text-sm text-[var(--text-muted)]">Loading equipment details...</div>`,
  });

  try {
    const data = await apiCall('getEquipment', { equipment_no: equipmentNo });
    const eq = data.equipment;
    const qrDataUrl = await QRCode.toDataURL(eq.equipment_no, {
      width: 220,
      margin: 2,
      color: { dark: '#0A3D91', light: '#ffffff' },
    });

    bodyEl.innerHTML = `
      <div class="space-y-5">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <img src="${eq.photo_url || './favicon.svg'}" alt="${eq.description}" class="w-full h-52 object-cover rounded-md border border-[var(--border)] bg-slate-100" />
          <div class="space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-sm font-extrabold text-brand-blue-600 dark:text-brand-blue-300">${eq.equipment_no}</span>
              ${renderStatusTag(eq.status, data.currentTransaction?.days_past_due > 0)}
            </div>
            <h3 class="font-display font-bold text-lg text-[var(--text)]">${eq.description}</h3>
            <dl class="text-xs space-y-1 text-[var(--text-muted)]">
              <div><strong>Brand:</strong> ${eq.brand || '—'}</div>
              <div><strong>Model:</strong> ${eq.model || '—'}</div>
              <div><strong>Serial No.:</strong> ${eq.serial_no || '—'}</div>
              <div><strong>Registered By:</strong> ${eq.registered_by || '—'}</div>
            </dl>
          </div>
        </div>

        ${
          data.currentBorrower
            ? `<div class="rounded-md border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs space-y-1">
                <div class="font-bold text-[var(--text)]">Currently Borrowed By: ${data.currentBorrower.full_name}</div>
                <div class="text-[var(--text-muted)]">${data.currentBorrower.division} · ${data.currentBorrower.contact_no} · Due: <strong>${data.currentTransaction.due_date}</strong></div>
              </div>`
            : ''
        }

        <div class="flex flex-col sm:flex-row items-center gap-4 rounded-md border border-[var(--border)] bg-[var(--surface-sunken)] p-4">
          <img src="${qrDataUrl}" alt="QR Code for ${eq.equipment_no}" class="w-28 h-28 rounded-sm bg-white p-1 border border-[var(--border)]" />
          <div class="space-y-2 text-center sm:text-left">
            <div class="text-sm font-bold text-[var(--text)]">Equipment QR Label</div>
            <p class="text-xs text-[var(--text-muted)]">Encodes plain Equipment No. (<code>${eq.equipment_no}</code>) for instant Borrow/Return routing.</p>
            <div class="flex flex-wrap justify-center sm:justify-start gap-2">
              <a href="${qrDataUrl}" download="QR-${eq.equipment_no}.png" class="btn-ebms btn-primary !min-h-[36px] text-xs">Download PNG</a>
              <button type="button" id="print-qr-btn" class="btn-ebms btn-ghost !min-h-[36px] text-xs">Print Label</button>
            </div>
          </div>
        </div>

        ${
          data.history?.length
            ? `<div>
                <h4 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">Recent History</h4>
                <div class="space-y-1.5 text-xs">
                  ${data.history
                    .slice(0, 5)
                    .map(
                      (h) => `
                    <div class="flex items-center justify-between py-1.5 border-b border-[var(--border)]">
                      <span><strong>${h.borrower_name || h.borrower_id}</strong> — ${h.purpose}</span>
                      <span class="text-[var(--text-muted)]">${h.status} (${new Date(h.borrowed_at).toLocaleDateString()})</span>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </div>
    `;

    bodyEl.querySelector('#print-qr-btn').addEventListener('click', () => {
      const win = window.open('', '_blank', 'width=420,height=480');
      if (!win) return;
      win.document.write(`
        <html><body style="font-family:Inter,sans-serif;text-align:center;padding:24px;">
          <img src="${qrDataUrl}" style="width:220px;height:220px;" />
          <h2 style="margin:12px 0 4px;">${eq.equipment_no}</h2>
          <p style="margin:0;color:#475569;font-size:14px;">${eq.description}</p>
          <script>window.onload=()=>window.print();<\/script>
        </body></html>
      `);
      win.document.close();
    });
  } catch (err) {
    bodyEl.innerHTML = `<p class="text-sm text-brand-red-600">${err.message || 'Unable to load equipment'}</p>`;
  }
}
