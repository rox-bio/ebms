import { animate as animeAnimate } from 'animejs';

export function renderProgressBar(value, max = 100, colorClass = 'bg-brand-blue-600') {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  return `
    <div class="w-full h-2.5 rounded-full bg-[var(--surface-sunken)] overflow-hidden" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
      <div class="h-full rounded-full ${colorClass} transition-all duration-500" style="width: ${pct}%"></div>
    </div>
  `;
}

export function createProgressRing(container, percentage, { size = 112, stroke = 10, color = '#0A3D91' } = {}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(100, Math.max(0, percentage));

  container.innerHTML = `
    <div class="relative inline-flex items-center justify-center" style="width:${size}px;height:${size}px" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
      <svg width="${size}" height="${size}" class="-rotate-90">
        <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="var(--surface-sunken)" stroke-width="${stroke}" />
        <circle class="ring-fg" cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
          stroke-dasharray="${circumference}" stroke-dashoffset="${circumference}" />
      </svg>
      <span class="absolute text-lg font-extrabold font-display text-[var(--text)] ring-label">0%</span>
    </div>
  `;

  const circle = container.querySelector('.ring-fg');
  const label = container.querySelector('.ring-label');
  const targetOffset = circumference * (1 - pct / 100);

  animeAnimate(circle, {
    strokeDashoffset: [circumference, targetOffset],
    duration: 900,
    ease: 'outCubic',
  });

  const counter = { val: 0 };
  animeAnimate(counter, {
    val: pct,
    duration: 900,
    ease: 'outCubic',
    onUpdate: () => {
      label.textContent = `${Math.round(counter.val)}%`;
    },
  });
}
