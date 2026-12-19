import { animate } from 'motion';
import { getState } from './state.js';

const routes = new Map();
let activeCleanup = null;

export function registerRoute(path, renderFn) {
  routes.set(path, renderFn);
}

export function navigate(path) {
  if (window.location.hash === `#${path}`) {
    handleRoute();
  } else {
    window.location.hash = `#${path}`;
  }
}

export function currentRoute() {
  const raw = window.location.hash.replace(/^#/, '') || '/dashboard';
  const [path, queryStr] = raw.split('?');
  return {
    path: path || '/dashboard',
    query: new URLSearchParams(queryStr || ''),
  };
}

export async function handleRoute() {
  const { path, query } = currentRoute();
  const { token } = getState();

  const publicRoutes = ['/login', '/otp'];
  if (!token && !publicRoutes.includes(path)) {
    window.location.hash = '#/login';
    return;
  }
  if (token && publicRoutes.includes(path)) {
    window.location.hash = '#/dashboard';
    return;
  }

  const renderFn = routes.get(path) || routes.get('/dashboard');
  if (!renderFn) return;

  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }

  const outlet = document.getElementById('route-outlet') || document.getElementById('app');
  if (!outlet) return;

  const cleanup = await renderFn(outlet, query);
  if (typeof cleanup === 'function') {
    activeCleanup = cleanup;
  }

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced) {
    animate(
      outlet,
      { opacity: [0.4, 1], transform: ['translateY(8px)', 'translateY(0px)'] },
      { duration: 0.24, easing: [0.2, 0, 0, 1] }
    );
  }
}

export function initRouter() {
  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}
