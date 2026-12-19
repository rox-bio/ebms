import { animate as animeAnimate } from 'animejs';
import {
  Chart,
  DoughnutController,
  ArcElement,
  LineController,
  LineElement,
  PointElement,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { ensureAppShell } from '../components/shell.js';
import { apiCall } from '../api.js';
import { setState } from '../state.js';
import { createProgressRing } from '../components/progress.js';
import { showToast } from '../components/toast.js';

Chart.register(
  DoughnutController,
  ArcElement,
  LineController,
  LineElement,
  PointElement,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler
);

export async function renderDashboard(outlet) {
  ensureAppShell();

  outlet.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl sm:text-3xl font-extrabold font-display text-[var(--text)]">Dashboard</h1>
          <p class="text-sm text-[var(--text-muted)]">Live equipment utilization, return health, and AI insights</p>
        </div>
        <div class="flex items-center gap-2">
          <a href="#/library?register=1" class="btn-ebms btn-primary text-xs sm:text-sm">+ Register Equipment</a>
          <a href="#/borrow-return" class="btn-ebms btn-ghost text-xs sm:text-sm">Borrow / Return</a>
        </div>
      </div>

      <!-- KPI Tiles -->
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5" id="dash-kpis">
        ${Array.from({ length: 6 })
          .map(
            () => `<div class="concave-card p-4 animate-pulse h-24 bg-[var(--surface-raised)]"></div>`
          )
          .join('')}
      </div>

      <!-- Charts Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="concave-card p-5 flex flex-col justify-between">
          <h2 class="text-sm font-bold font-display text-[var(--text)] mb-3">Equipment Status</h2>
          <div class="h-52 relative"><canvas id="chart-status"></canvas></div>
        </div>

        <div class="concave-card p-5 lg:col-span-2">
          <h2 class="text-sm font-bold font-display text-[var(--text)] mb-3">Borrows Over Time</h2>
          <div class="h-52 relative"><canvas id="chart-timeline"></canvas></div>
        </div>

        <div class="concave-card p-5 lg:col-span-2">
          <h2 class="text-sm font-bold font-display text-[var(--text)] mb-3">Top Borrowed Equipment</h2>
          <div class="h-56 relative"><canvas id="chart-top-eq"></canvas></div>
        </div>

        <div class="concave-card p-5 flex flex-col items-center justify-center text-center gap-3">
          <h2 class="text-sm font-bold font-display text-[var(--text)]">On-Time Return Rate</h2>
          <div id="dash-ontime-ring"></div>
          <p class="text-xs text-[var(--text-muted)]">Percentage of returned items on or before due date</p>
        </div>

        <div class="concave-card p-5 lg:col-span-3">
          <h2 class="text-sm font-bold font-display text-[var(--text)] mb-3">Borrows by Division / Unit</h2>
          <div class="h-56 relative"><canvas id="chart-divisions"></canvas></div>
        </div>
      </div>

      <!-- AI Analytics Panel -->
      <section class="concave-card p-5 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-extrabold font-display text-[var(--text)]">AI Analytics &amp; Insights</h2>
            <p class="text-xs text-[var(--text-muted)]">Rule-based operational signals + optional de-identified LLM summary</p>
          </div>
          <button type="button" id="dash-refresh-ai" class="btn-ebms btn-ghost !min-h-[38px] text-xs">Refresh insights</button>
        </div>
        <div id="dash-insights" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
        <div id="dash-ai-narrative" class="hidden rounded-md bg-brand-blue-600/8 border border-brand-blue-600/20 p-4 text-sm text-[var(--text)] whitespace-pre-line"></div>
      </section>
    </div>
  `;

  const charts = [];
  try {
    const [boot, dash] = await Promise.all([apiCall('getBootstrap'), apiCall('getDashboard')]);
    setState({ equipment: boot.equipment, counts: boot.counts, settings: boot.settings, user: boot.user });

    const kpiDefs = [
      { label: 'Total Equipment', val: dash.kpis.totalEquipment, color: 'text-brand-blue-600' },
      { label: 'Available', val: dash.kpis.available, color: 'text-emerald-600' },
      { label: 'Borrowed', val: dash.kpis.borrowed, color: 'text-amber-600' },
      { label: 'Overdue', val: dash.kpis.overdue, color: 'text-brand-red-600' },
      { label: 'Borrows This Month', val: dash.kpis.borrowsThisMonth, color: 'text-brand-blue-600' },
      { label: 'Avg Loan (Days)', val: dash.kpis.avgLoanDays, color: 'text-[var(--text)]', decimal: true },
    ];

    const kpiContainer = document.getElementById('dash-kpis');
    kpiContainer.innerHTML = kpiDefs
      .map(
        (k, idx) => `
        <div class="concave-card concave-card-interactive p-4">
          <div class="text-xs font-semibold text-[var(--text-muted)]">${k.label}</div>
          <div class="kpi-num mt-1.5 text-2xl sm:text-3xl font-extrabold font-display ${k.color}" data-idx="${idx}">0</div>
        </div>
      `
      )
      .join('');

    kpiDefs.forEach((k, idx) => {
      const el = kpiContainer.querySelector(`[data-idx="${idx}"]`);
      const obj = { v: 0 };
      animeAnimate(obj, {
        v: k.val,
        duration: 750,
        ease: 'outCubic',
        onUpdate: () => {
          el.textContent = k.decimal ? obj.v.toFixed(1) : Math.round(obj.v);
        },
      });
    });

    createProgressRing(document.getElementById('dash-ontime-ring'), dash.kpis.onTimeRate, {
      color: dash.kpis.onTimeRate >= 80 ? '#16a34a' : '#d97706',
    });

    // Charts
    charts.push(
      new Chart(document.getElementById('chart-status'), {
        type: 'doughnut',
        data: {
          labels: ['Available', 'Borrowed (On Time)', 'Overdue'],
          datasets: [
            {
              data: dash.charts.status,
              backgroundColor: ['#16a34a', '#FCD116', '#CE1126'],
              borderWidth: 0,
            },
          ],
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: '66%' },
      })
    );

    charts.push(
      new Chart(document.getElementById('chart-timeline'), {
        type: 'line',
        data: {
          labels: dash.charts.timeline.labels,
          datasets: [
            {
              label: 'Borrows',
              data: dash.charts.timeline.values,
              borderColor: '#0A3D91',
              backgroundColor: 'rgba(10, 61, 145, 0.14)',
              fill: true,
              tension: 0.35,
            },
          ],
        },
        options: { responsive: true, maintainAspectRatio: false },
      })
    );

    charts.push(
      new Chart(document.getElementById('chart-top-eq'), {
        type: 'bar',
        data: {
          labels: dash.charts.topEquipment.map((x) => x.label),
          datasets: [
            {
              label: 'Checkouts',
              data: dash.charts.topEquipment.map((x) => x.count),
              backgroundColor: '#0A3D91',
              borderRadius: 6,
            },
          ],
        },
        options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false },
      })
    );

    const divNames = Object.keys(dash.charts.divisions || {});
    charts.push(
      new Chart(document.getElementById('chart-divisions'), {
        type: 'bar',
        data: {
          labels: divNames.length ? divNames : ['No Data'],
          datasets: [
            {
              label: 'Returned',
              data: divNames.map((d) => dash.charts.divisions[d].returned),
              backgroundColor: '#0A3D91',
              borderRadius: 4,
            },
            {
              label: 'Currently Open',
              data: divNames.map((d) => dash.charts.divisions[d].open),
              backgroundColor: '#CE1126',
              borderRadius: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: { x: { stacked: true }, y: { stacked: true } },
        },
      })
    );

    renderInsights(dash.insights);

    document.getElementById('dash-refresh-ai').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Refreshing...';
      try {
        const ai = await apiCall('getAiInsights', { force: true });
        renderInsights(ai.insights || dash.insights);
        const nar = document.getElementById('dash-ai-narrative');
        if (ai.narrative) {
          nar.textContent = ai.narrative;
          nar.classList.remove('hidden');
        } else {
          showToast('Rule-based insights refreshed (no LLM key configured)', 'info');
        }
      } catch (err) {
        showToast(err.message || 'Failed to refresh insights', 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Refresh insights';
      }
    });
  } catch (err) {
    showToast(err.message || 'Failed to load dashboard', 'error');
  }

  return () => charts.forEach((c) => c.destroy());
}

function renderInsights(insights = []) {
  const container = document.getElementById('dash-insights');
  if (!container) return;
  const badgeColors = {
    warning: 'border-amber-500/40 bg-amber-500/10',
    danger: 'border-brand-red-600/40 bg-brand-red-600/10',
    success: 'border-emerald-500/40 bg-emerald-500/10',
    info: 'border-brand-blue-600/35 bg-brand-blue-600/8',
    neutral: 'border-[var(--border)] bg-[var(--surface-sunken)]',
  };
  container.innerHTML = insights
    .map(
      (ins) => `
      <div class="rounded-md border p-4 ${badgeColors[ins.type] || badgeColors.neutral}">
        <div class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">${ins.title}</div>
        <p class="mt-1 text-sm font-medium text-[var(--text)]">${ins.text}</p>
      </div>
    `
    )
    .join('');
}
