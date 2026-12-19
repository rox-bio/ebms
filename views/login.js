import { APP_CONFIG } from '../config.js';
import { getState, setState } from '../state.js';
import { apiCall } from '../api.js';
import { navigate } from '../router.js';
import { showToast } from '../components/toast.js';
import { unmountAppShell } from '../components/shell.js';
import { mountTricolorAbstract } from '../effects/abstract.js';
import { mountTricolorRibbon } from '../effects/ribbon.js';

export function renderLogin(outlet) {
  unmountAppShell();
  const app = document.getElementById('app');
  const currentApiUrl = APP_CONFIG.getApiUrl();

  app.innerHTML = `
    <div class="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div class="w-full max-w-md concave-card p-6 sm:p-8 relative z-10 space-y-6">
        <div class="flex items-center gap-3.5">
          <img src="./favicon.svg" alt="EBMS Logo" class="w-12 h-12 rounded-md shadow-md" />
          <div>
            <h1 class="text-xl sm:text-2xl font-extrabold font-display text-[var(--text)]">Sign in to EBMS</h1>
            <p class="text-xs text-[var(--text-muted)]">Equipment Borrower Management System</p>
          </div>
        </div>

        ${
          !currentApiUrl
            ? `<div class="rounded-md bg-brand-blue-600/10 border border-brand-blue-600/25 px-3.5 py-2.5 text-xs text-[var(--text)]">
                <strong>Demo Mode active:</strong> No Apps Script URL configured yet. Enter any email to preview the full app.
              </div>`
            : ''
        }

        <form id="login-form" class="space-y-4">
          <div>
            <label for="login-email" class="block text-sm font-semibold mb-1.5 text-[var(--text)]">Registered Email</label>
            <input id="login-email" type="email" required autocomplete="email"
              class="ebms-input" placeholder="name@dswd.gov.ph"
              value="${getState().pendingEmail || (!currentApiUrl ? 'dttanggol.fo10@dswd.gov.ph' : '')}" />
          </div>

          <label class="flex items-center gap-2.5 text-sm text-[var(--text-muted)] cursor-pointer select-none">
            <input id="login-keep" type="checkbox" class="rounded border-[var(--border)] text-brand-blue-600 focus:ring-brand-blue-600" ${getState().keepSignedIn ? 'checked' : ''} />
            <span>Keep me signed in on this device</span>
          </label>

          <button type="submit" id="login-submit" class="btn-ebms btn-primary w-full">
            <span>Send Verification Code</span>
          </button>
        </form>

        <details class="text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border)]">
          <summary class="cursor-pointer font-semibold hover:text-[var(--text)]">Backend Connection (Google Apps Script)</summary>
          <div class="mt-2.5 space-y-2">
            <input id="login-api-url" type="url" class="ebms-input !min-h-[38px] text-xs" placeholder="https://script.google.com/macros/s/.../exec" value="${currentApiUrl}" />
            <button type="button" id="login-save-url" class="btn-ebms btn-ghost !min-h-[36px] text-xs w-full">Save API URL</button>
          </div>
        </details>
      </div>
    </div>
  `;

  const cleanups = [mountTricolorAbstract(app), mountTricolorRibbon(app)];

  app.querySelector('#login-save-url').addEventListener('click', () => {
    const val = app.querySelector('#login-api-url').value.trim();
    APP_CONFIG.setApiUrl(val);
    showToast(val ? 'Apps Script URL saved' : 'Switched to Demo Mode', 'success');
    renderLogin(outlet);
  });

  app.querySelector('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = app.querySelector('#login-email').value.trim().toLowerCase();
    const keepSignedIn = app.querySelector('#login-keep').checked;
    const btn = app.querySelector('#login-submit');
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = '<span>Sending code...</span>';

    try {
      const res = await apiCall('requestOtp', { email });
      setState({ pendingEmail: email, keepSignedIn });
      showToast(res.message || 'Verification code sent', 'info');
      navigate('/otp');
    } catch (err) {
      showToast(err.message || 'Failed to send verification code', 'error');
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      btn.innerHTML = '<span>Send Verification Code</span>';
    }
  });

  return () => cleanups.forEach((fn) => fn());
}
