import { openModal } from './modal.js';

export function openQrScanner({ onDetected }) {
  let stopFn = () => {};

  const { bodyEl, close } = openModal({
    title: 'Scan Equipment QR Code',
    maxWidth: 'max-w-md',
    contentHtml: `
      <div class="space-y-4">
        <div id="qr-reader-region" class="w-full rounded-md overflow-hidden bg-slate-900 min-h-[240px] flex items-center justify-center text-white text-sm">
          Starting camera...
        </div>
        <p class="qr-status text-xs text-[var(--text-muted)] text-center">Point your camera at the Equipment No. QR label.</p>
        <form class="qr-manual-form flex gap-2">
          <input type="text" class="ebms-input qr-manual-input" placeholder="Or type Equipment No. manually..." />
          <button type="submit" class="btn-ebms btn-primary shrink-0">Go</button>
        </form>
      </div>
    `,
    onClose: () => stopFn(),
  });

  const region = bodyEl.querySelector('#qr-reader-region');
  const statusEl = bodyEl.querySelector('.qr-status');

  bodyEl.querySelector('.qr-manual-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = bodyEl.querySelector('.qr-manual-input').value.trim();
    if (val) {
      close();
      onDetected(val);
    }
  });

  (async () => {
    // Prefer native BarcodeDetector when available
    if ('BarcodeDetector' in window && navigator.mediaDevices?.getUserMedia) {
      try {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        const video = document.createElement('video');
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        video.className = 'w-full h-64 object-cover';
        region.innerHTML = '';
        region.appendChild(video);
        await video.play();

        let active = true;
        stopFn = () => {
          active = false;
          stream.getTracks().forEach((t) => t.stop());
        };

        const scanLoop = async () => {
          if (!active) return;
          try {
            const codes = await detector.detect(video);
            if (codes.length && codes[0].rawValue) {
              const val = codes[0].rawValue.trim();
              stopFn();
              close();
              onDetected(val);
              return;
            }
          } catch {}
          requestAnimationFrame(scanLoop);
        };
        requestAnimationFrame(scanLoop);
        return;
      } catch {
        // Fall through to html5-qrcode or manual fallback
      }
    }

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = new Html5Qrcode('qr-reader-region');
      stopFn = () => {
        scanner.stop().catch(() => {});
      };
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 210, height: 210 } },
        (decodedText) => {
          stopFn();
          close();
          onDetected(decodedText.trim());
        },
        () => {}
      );
    } catch {
      region.innerHTML = `<div class="p-6 text-center text-slate-300 text-xs">Camera unavailable or permission denied. Enter the Equipment No. manually below.</div>`;
      statusEl.textContent = 'Camera permission denied — manual entry active.';
    }
  })();
}
