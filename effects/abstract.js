import { TRICOLOR_HEX } from '../config.js';

export function mountTricolorAbstract(container) {
  const layer = document.createElement('div');
  layer.className =
    'pointer-events-none fixed bottom-0 right-0 z-0 overflow-hidden hidden min-[480px]:block w-[360px] h-[320px] md:w-[460px] md:h-[400px] opacity-85 dark:opacity-55';
  layer.setAttribute('aria-hidden', 'true');

  // 45% Blue, 45% Red, 10% Yellow visual composition
  layer.innerHTML = `
    <svg viewBox="0 0 460 400" class="w-full h-full will-change-transform abstract-svg">
      <!-- Blue 45% -->
      <path class="blob-blue" d="M210,120 C295,65 415,95 460,180 L460,400 L140,400 C115,310 140,165 210,120 Z" fill="${TRICOLOR_HEX.blue}" opacity="0.22"/>
      <polygon class="shard-blue" points="295,185 435,145 450,275 320,310" fill="${TRICOLOR_HEX.blue}" opacity="0.34"/>
      <!-- Red 45% -->
      <path class="blob-red" d="M250,210 C330,150 430,215 460,285 L460,400 L195,400 C185,320 205,245 250,210 Z" fill="${TRICOLOR_HEX.red}" opacity="0.22"/>
      <polygon class="shard-red" points="335,250 455,230 455,375 350,360" fill="${TRICOLOR_HEX.red}" opacity="0.30"/>
      <!-- Yellow 10% -->
      <path class="shard-yellow" d="M275,295 C325,255 385,275 410,320 C385,355 305,345 275,295 Z" fill="${TRICOLOR_HEX.yellow}" opacity="0.65"/>
    </svg>
  `;

  container.appendChild(layer);

  const svg = layer.querySelector('.abstract-svg');
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return () => layer.remove();

  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let rafId = null;

  const onMove = (e) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 18;
    const ny = (e.clientY / window.innerHeight - 0.5) * 18;
    targetX = -nx;
    targetY = -ny;
  };

  window.addEventListener('pointermove', onMove, { passive: true });

  const tick = (t) => {
    const driftX = Math.sin(t * 0.0006) * 6;
    const driftY = Math.cos(t * 0.0005) * 6;
    curX += (targetX + driftX - curX) * 0.06;
    curY += (targetY + driftY - curY) * 0.06;
    svg.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onMove);
    layer.remove();
  };
}
