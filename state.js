const STORAGE_KEY_TOKEN = 'ebms_session_token';
const STORAGE_KEY_USER = 'ebms_session_user';
const STORAGE_KEY_THEME = 'ebms_theme';
const STORAGE_KEY_VIEW = 'ebms_library_view';
const STORAGE_KEY_CACHE = 'ebms_equipment_cache';

function loadInitialTheme() {
  const saved = localStorage.getItem(STORAGE_KEY_THEME);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function loadSession() {
  const token =
    sessionStorage.getItem(STORAGE_KEY_TOKEN) ||
    localStorage.getItem(STORAGE_KEY_TOKEN) ||
    '';
  const rawUser =
    sessionStorage.getItem(STORAGE_KEY_USER) ||
    localStorage.getItem(STORAGE_KEY_USER) ||
    'null';
  let user = null;
  try {
    user = JSON.parse(rawUser);
  } catch {
    user = null;
  }
  return { token, user };
}

function loadCachedEquipment() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_CACHE) || '[]');
  } catch {
    return [];
  }
}

const initialSession = loadSession();

const state = {
  token: initialSession.token,
  user: initialSession.user,
  pendingEmail: '',
  keepSignedIn: Boolean(localStorage.getItem(STORAGE_KEY_TOKEN)),
  theme: loadInitialTheme(),
  libraryView: localStorage.getItem(STORAGE_KEY_VIEW) || 'card', // 'thumbnail' | 'card' | 'swipe'
  equipment: loadCachedEquipment(),
  counts: { total: 0, available: 0, borrowed: 0, overdue: 0 },
  settings: {
    org_name: 'DSWD FO10 — Equipment Borrower Management',
    timezone: 'Asia/Manila',
    overdue_frequency: 'daily',
    send_borrow_receipt: false,
  },
  installPrompt: null,
  swUpdateAvailable: false,
  loadingBootstrap: false,
};

const listeners = new Set();

export function getState() {
  return state;
}

export function setState(patch) {
  Object.assign(state, patch);
  if (patch.theme) {
    document.documentElement.setAttribute('data-theme', patch.theme);
    localStorage.setItem(STORAGE_KEY_THEME, patch.theme);
  }
  if (patch.libraryView) {
    localStorage.setItem(STORAGE_KEY_VIEW, patch.libraryView);
  }
  if (patch.equipment) {
    try {
      localStorage.setItem(STORAGE_KEY_CACHE, JSON.stringify(patch.equipment));
    } catch {
      // Ignore quota errors on large caches
    }
  }
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function saveSession(token, user, keepSignedIn) {
  const target = keepSignedIn ? localStorage : sessionStorage;
  const other = keepSignedIn ? sessionStorage : localStorage;
  other.removeItem(STORAGE_KEY_TOKEN);
  other.removeItem(STORAGE_KEY_USER);
  target.setItem(STORAGE_KEY_TOKEN, token);
  target.setItem(STORAGE_KEY_USER, JSON.stringify(user));
  setState({ token, user, keepSignedIn });
}

export function clearSession() {
  sessionStorage.removeItem(STORAGE_KEY_TOKEN);
  sessionStorage.removeItem(STORAGE_KEY_USER);
  localStorage.removeItem(STORAGE_KEY_TOKEN);
  localStorage.removeItem(STORAGE_KEY_USER);
  setState({ token: '', user: null });
}

// Apply initial theme immediately
document.documentElement.setAttribute('data-theme', state.theme);
