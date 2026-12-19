import { animate, stagger } from 'motion';
import { animate as animeAnimate } from 'animejs';
import { getState, saveSession } from '../state.js';
import { apiCall } from '../api.js';
import { navigate } from '../router.js';
import { showToast } from '../components/toast.js';
import { unmountAppShell } from '../components/shell.js';
import { mountTricolorAbstract } from '../effects/abstract.js';
import { mountTricolorRibbon } from '../effects/ribbon.js';

export function renderOtp() {
  unmountAppShell();
  const { pendingEmail, keepSignedIn } = getState();
  if (!pendingEmail) {
    navigate('/login');
    return;
  }

  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div class="otp-card w-full max-w-md concave-card p-6 sm:p-8 relative z-10 space-y-6 text-center">
        <div>
          <span class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-brand-blue-600/12 text-brand-blue-600 mb-3">
            <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
          </span>
          <h1 class="text-xl sm:text-2xl font-extrabold font-display text-[var(--text)]">Enter 6-Digit Code</h1>
          <p class="text-xs sm:text-sm text-[var(--text-muted)] mt-1">Sent to <strong class="text-[var(--text)]">${pendingEmail}</strong></p>
        </div>

        <div class="otp-boxes flex items-center justify-center gap-2 sm:gap-3" role="group" aria-label="6-digit verification code">
          ${[0, 1, 2, 3, 4, 5]
            .map(
              (i) => `
            <input type="text" inputmode="numeric" maxlength="1" pattern="[0-9]*"
              autocomplete="${i === 0 ? 'one-time-code' : 'off'}"
              aria-label="Digit ${i + 1}"
              class="otp-digit w-11 h-14 sm:w-12 sm:h-14 text-center text-xl font-extrabold font-display rounded-md border-2 border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text)] focus:border-brand-blue-600 focus:ring-4 focus:ring-brand-blue-600/20 focus:-translate-y-0.5 transition-all" />
          `
            )
            .join('')}
        </div>

        <div class="otp-success-anim hidden flex-col items-center gap-2 py-2">
          <svg class="w-14 h-14" viewBox="0 0 52 52">
            <circle cx="26" cy="26" r="23" fill="none" stroke="#16a34a" stroke-width="3.5" class="check-circle" stroke-dasharray="145" stroke-dashoffset="145" />
            <path fill="none" stroke="#16a34a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M15 27l7 7 15-15" class="check-mark" stroke-dasharray="40" stroke-dashoffset="40" />
          </svg>
          <p class="text-sm font-bold text-emerald-600">Verified! Opening EBMS...</p>
        </div>

        <div class="flex items-center justify-between text-xs pt-2">
          <button type="button" id="otp-back-btn" class="text-[var(--text-muted)] hover:text-[var(--text)] font-semibold">← Change email</button>
          <div class="flex items-center gap-2">
            <svg class="w-5 h-5 -rotate-90" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" fill="none" stroke="var(--border)" stroke-width="2.5"/>
              <circle id="resend-ring" cx="12" cy="12" r="9" fill="none" stroke="#0A3D91" stroke-width="2.5" stroke-dasharray="56.5" stroke-dashoffset="0"/>
            </svg>
            <button type="button" id="otp-resend-btn" disabled class="font-semibold text-brand-blue-600 disabled:text-[var(--text-muted)]">
              Resend in 60s
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  const cleanups = [mountTricolorAbstract(app), mountTricolorRibbon(app)];
  const inputs = Array.from(app.querySelectorAll('.otp-digit'));
  const card = app.querySelector('.otp-card');

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced) {
    animate(
      inputs,
      { opacity: [0, 1], transform: ['translateY(10px) scale(0.92)', 'translateY(0) scale(1)'] },
      { delay: stagger(0.05), duration: 0.28 }
    );
  }

  inputs[0].focus();

  let submitting = false;
  async function submitCode() {
    if (submitting) return;
    const code = inputs.map((i) => i.value).join('');
    if (!/^\d{6}$/.test(code)) return;
    submitting = true;
    inputs.forEach((i) => (i.disabled = true));

    try {
      const res = await apiCall('verifyOtp', { email: pendingEmail, code });
      inputs.forEach((i) => i.classList.add('border-emerald-500', 'bg-emerald-500/10'));
      const animBox = app.querySelector('.otp-success-anim');
      animBox.classList.remove('hidden');
      animBox.classList.add('flex');

      animeAnimate('.check-circle', {
        strokeDashoffset: [145, 0],
        duration: 420,
        ease: 'outQuad',
      });
      animeAnimate('.check-mark', {
        strokeDashoffset: [40, 0],
        delay: 180,
        duration: 320,
        ease: 'outQuad',
      });

      saveSession(res.token, res.user, keepSignedIn);
      setTimeout(() => navigate('/dashboard'), 720);
    } catch (err) {
      submitting = false;
      inputs.forEach((i) => {
        i.disabled = false;
        i.value = '';
      });
      inputs[0].focus();
      if (!prefersReduced) {
        animate(card, { transform: ['translateX(-8px)', 'translateX(8px)', 'translateX(-5px)', 'translateX(0)'] }, { duration: 0.32 });
      }
      showToast(err.message || 'Invalid verification code', 'error');
    }
  }

  inputs.forEach((input, idx) => {
    input.addEventListener('input', (e) => {
      const val = e.target.value.replace(/\D/g, '');
      if (val.length > 1) {
        // Handle autofill/paste into one box
        val.slice(0, 6).split('').forEach((ch, offset) => {
          if (inputs[idx + offset]) inputs[idx + offset].value = ch;
        });
        const nextIdx = Math.min(5, idx + val.length);
        inputs[nextIdx].focus();
        submitCode();
        return;
      }
      e.target.value = val;
      if (val && idx < 5) inputs[idx + 1].focus();
      if (inputs.every((i) => i.value.length === 1)) submitCode();
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !input.value && idx > 0) {
        inputs[idx - 1].focus();
      }
    });

    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
      pasted.split('').forEach((ch, i) => {
        if (inputs[i]) inputs[i].value = ch;
      });
      if (pasted.length === 6) submitCode();
      else if (inputs[pasted.length]) inputs[pasted.length].focus();
    });
  });

  // 60-second resend timer
  let secondsLeft = 60;
  const resendBtn = app.querySelector('#otp-resend-btn');
  const ring = app.querySelector('#resend-ring');
  const timer = setInterval(() => {
    secondsLeft--;
    if (secondsLeft <= 0) {
      clearInterval(timer);
      resendBtn.disabled = false;
      resendBtn.textContent = 'Resend code';
      ring.setAttribute('stroke-dashoffset', '56.5');
    } else {
      resendBtn.textContent = `Resend in ${secondsLeft}s`;
      ring.setAttribute('stroke-dashoffset', String(56.5 * (1 - secondsLeft / 60)));
    }
  }, 1000);

  resendBtn.addEventListener('click', async () => {
    resendBtn.disabled = true;
    try {
      const res = await apiCall('requestOtp', { email: pendingEmail });
      showToast(res.message || 'New code sent', 'info');
      secondsLeft = 60;
    } catch (err) {
      showToast(err.message || 'Unable to resend', 'error');
      resendBtn.disabled = false;
    }
  });

  app.querySelector('#otp-back-btn').addEventListener('click', () => navigate('/login'));

  return () => {
    clearInterval(timer);
    cleanups.forEach((fn) => fn());
  };
}
