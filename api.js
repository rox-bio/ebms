import { APP_CONFIG } from './config.js';
import { getState, clearSession } from './state.js';
import { demoApiCall } from './demo-backend.js';

export class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code || 'SERVER';
  }
}

export async function apiCall(action, payload = {}) {
  const apiUrl = APP_CONFIG.getApiUrl();
  if (!apiUrl) {
    return demoApiCall(action, payload);
  }

  const { token } = getState();
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({ action, token, payload }),
  });

  if (!res.ok) {
    throw new ApiError('SERVER', `Network error (${res.status})`);
  }

  const json = await res.json();
  if (!json.ok) {
    if (json.error === 'UNAUTHORIZED') {
      clearSession();
      window.location.hash = '#/login';
    }
    throw new ApiError(json.error, json.message || 'Request failed');
  }
  return json.data;
}
