export const TRICOLOR = [0.45, 0.45, 0.10];

export const TRICOLOR_HEX = {
  blue: '#0A3D91',
  red: '#CE1126',
  yellow: '#FCD116',
};

export const APP_CONFIG = {
  appName: 'EBMS',
  fullTitle: 'Equipment Borrower Management System',
  timezone: 'Asia/Manila',
  getApiUrl() {
    return (
      import.meta.env.VITE_API_URL ||
      localStorage.getItem('ebms_api_url') ||
      ''
    ).trim();
  },
  setApiUrl(url) {
    if (url) {
      localStorage.setItem('ebms_api_url', url.trim());
    } else {
      localStorage.removeItem('ebms_api_url');
    }
  },
};
