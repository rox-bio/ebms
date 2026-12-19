import SignaturePad from 'signature_pad';

export function mountSignaturePad(container, { label = 'Signature', required = true } = {}) {
  container.innerHTML = `
    <div class="space-y-2">
      <div class="flex items-center justify-between gap-2">
        <label class="text-sm font-semibold text-[var(--text)]">
          ${label} ${required ? '<span class="text-brand-red-600">*</span>' : ''}
        </label>
        <div class="flex items-center gap-1.5">
          <button type="button" class="sig-undo-btn text-xs font-semibold px-2.5 py-1 rounded-sm border border-[var(--border)] hover:bg-[var(--surface-sunken)]">Undo</button>
          <button type="button" class="sig-clear-btn text-xs font-semibold px-2.5 py-1 rounded-sm border border-[var(--border)] hover:bg-[var(--surface-sunken)]">Clear</button>
        </div>
      </div>
      <div class="relative rounded-md border border-[var(--border)] bg-white overflow-hidden">
        <canvas class="sig-canvas w-full h-36 block touch-none cursor-crosshair"></canvas>
        <span class="sig-placeholder pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
          Sign inside this box
        </span>
      </div>
      <details class="text-xs text-[var(--text-muted)]">
        <summary class="cursor-pointer hover:text-[var(--text)]">Keyboard fallback: type full name instead</summary>
        <input type="text" class="ebms-input mt-2 sig-typed-fallback" placeholder="Type full name to confirm signature" />
      </details>
      <p class="sig-error text-xs text-brand-red-600 hidden">Signature required</p>
    </div>
  `;

  const canvas = container.querySelector('.sig-canvas');
  const placeholder = container.querySelector('.sig-placeholder');
  const typedInput = container.querySelector('.sig-typed-fallback');
  const errorEl = container.querySelector('.sig-error');

  const pad = new SignaturePad(canvas, {
    penColor: '#0f172a',
    backgroundColor: 'rgba(255,255,255,0)',
  });

  function resizeCanvas() {
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    const data = pad.toData();
    canvas.width = canvas.offsetWidth * ratio;
    canvas.height = canvas.offsetHeight * ratio;
    canvas.getContext('2d').scale(ratio, ratio);
    pad.clear();
    if (data && data.length) pad.fromData(data);
  }

  requestAnimationFrame(resizeCanvas);
  const ro = new ResizeObserver(() => resizeCanvas());
  ro.observe(canvas);

  pad.addEventListener('beginStroke', () => {
    placeholder.classList.add('hidden');
    errorEl.classList.add('hidden');
  });

  container.querySelector('.sig-clear-btn').addEventListener('click', () => {
    pad.clear();
    typedInput.value = '';
    placeholder.classList.remove('hidden');
  });

  container.querySelector('.sig-undo-btn').addEventListener('click', () => {
    const data = pad.toData();
    if (data.length) {
      data.pop();
      pad.fromData(data);
    }
    if (pad.isEmpty()) placeholder.classList.remove('hidden');
  });

  return {
    destroy() {
      ro.disconnect();
      pad.off();
    },
    isEmpty() {
      return pad.isEmpty() && !typedInput.value.trim();
    },
    validate() {
      const empty = this.isEmpty();
      errorEl.classList.toggle('hidden', !empty);
      return !empty;
    },
    toDataUrl() {
      if (!pad.isEmpty()) {
        return pad.toDataURL('image/png');
      }
      const typed = typedInput.value.trim();
      if (!typed) return '';
      // Render typed-name fallback onto a clean PNG
      const tmp = document.createElement('canvas');
      tmp.width = 480;
      tmp.height = 140;
      const ctx = tmp.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, tmp.width, tmp.height);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'italic 32px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(typed, 240, 70);
      return tmp.toDataURL('image/png');
    },
  };
}
