import { ensureAppShell } from '../components/shell.js';
import { APP_CONFIG } from '../config.js';
import { getState, setState } from '../state.js';
import { apiCall } from '../api.js';
import { showToast } from '../components/toast.js';

export function renderSettings(outlet) {
  ensureAppShell();
  const { theme, settings } = getState();
  const apiUrl = APP_CONFIG.getApiUrl();

  outlet.innerHTML = `
    <div class="space-y-6 max-w-2xl">
      <div>
        <h1 class="text-2xl font-extrabold font-display text-[var(--text)]">Settings</h1>
        <p class="text-sm text-[var(--text-muted)]">Appearance, Apps Script backend connection, and reminder controls</p>
      </div>

      <div class="concave-card p-5 space-y-4">
        <h2 class="font-display font-bold text-base text-[var(--text)]">Appearance</h2>
        <div class="flex items-center justify-between">
          <div>
            <div class="text-sm font-semibold text-[var(--text)]">Dark Mode</div>
            <div class="text-xs text-[var(--text-muted)]">Defaults to your system preference</div>
          </div>
          <button type="button" id="set-theme-toggle" class="btn-ebms btn-ghost text-xs">
            ${theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>
      </div>

      <div class="concave-card p-5 space-y-4">
        <h2 class="font-display font-bold text-base text-[var(--text)]">Google Apps Script Backend</h2>
        <div class="space-y-2">
          <label class="block text-xs font-semibold text-[var(--text-muted)]">Web App <code>/exec</code> URL</label>
          <input id="set-api-url" type="url" class="ebms-input" placeholder="https://script.google.com/macros/s/.../exec" value="${apiUrl}" />
          <div class="flex gap-2">
            <button type="button" id="set-save-url" class="btn-ebms btn-primary text-xs">Save URL</button>
            <button type="button" id="set-clear-url" class="btn-ebms btn-ghost text-xs">Use Demo Mode</button>
          </div>
        </div>
      </div>

      <div class="concave-card p-5 space-y-4">
        <h2 class="font-display font-bold text-base text-[var(--text)]">Email Reminders</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold mb-1">Overdue Frequency</label>
            <select id="set-overdue-freq" class="ebms-input">
              <option value="daily" ${settings.overdue_frequency === 'daily' ? 'selected' : ''}>Daily</option>
              <option value="every_3_days" ${settings.overdue_frequency === 'every_3_days' ? 'selected' : ''}>Every 3 days</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">Borrow Receipt Email</label>
            <select id="set-receipt" class="ebms-input">
              <option value="FALSE" ${!settings.send_borrow_receipt ? 'selected' : ''}>Disabled</option>
              <option value="TRUE" ${settings.send_borrow_receipt ? 'selected' : ''}>Send on borrow</option>
            </select>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" id="set-save-reminders" class="btn-ebms btn-primary text-xs">Save Reminder Settings</button>
          <button type="button" id="set-run-reminders" class="btn-ebms btn-danger text-xs">Run Reminders Now</button>
        </div>
      </div>

      <div class="concave-card p-5 space-y-2 text-xs text-[var(--text-muted)]">
        <h2 class="font-display font-bold text-sm text-[var(--text)]">Install as PWA</h2>
        <p><strong>Android / Desktop Chrome &amp; Edge:</strong> Use the <em>Install App</em> button in the header or the browser address bar icon.</p>
        <p><strong>iOS Safari:</strong> Tap the Share button and choose <em>Add to Home Screen</em>.</p>
      </div>
    </div>
  `;

  document.getElementById('set-theme-toggle').addEventListener('click', () => {
    const next = getState().theme === 'dark' ? 'light' : 'dark';
    setState({ theme: next });
    renderSettings(outlet);
  });

  document.getElementById('set-save-url').addEventListener('click', () => {
    const val = document.getElementById('set-api-url').value.trim();
    APP_CONFIG.setApiUrl(val);
    showToast('API URL updated', 'success');
  });

  document.getElementById('set-clear-url').addEventListener('click', () => {
    APP_CONFIG.setApiUrl('');
    document.getElementById('set-api-url').value = '';
    showToast('Switched to Demo Mode', 'info');
  });

  document.getElementById('set-save-reminders').addEventListener('click', async () => {
    try {
      const overdue_frequency = document.getElementById('set-overdue-freq').value;
      const send_borrow_receipt = document.getElementById('set-receipt').value;
      await apiCall('updateSettings', { overdue_frequency, send_borrow_receipt });
      setState({
        settings: {
          ...getState().settings,
          overdue_frequency,
          send_borrow_receipt: send_borrow_receipt === 'TRUE',
        },
      });
      showToast('Reminder settings saved', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save settings', 'error');
    }
  });

  document.getElementById('set-run-reminders').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Running...';
    try {
      const res = await apiCall('runRemindersNow');
      showToast(`Reminder run complete (sent: ${res.sent ?? res.sentCount ?? 0})`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to run reminders', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Run Reminders Now';
    }
  });
}
