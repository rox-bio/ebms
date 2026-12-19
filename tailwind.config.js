import flowbitePlugin from 'flowbite/plugin';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx,html}',
    './node_modules/flowbite/**/*.js',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: {
            50: '#eef4ff',
            100: '#d9e6ff',
            200: '#bcd3ff',
            300: '#8eb6ff',
            400: '#598eff',
            500: '#3366ff',
            600: '#0A3D91',
            700: '#083278',
            800: '#072860',
            900: '#051d47',
          },
          red: {
            50: '#fff0f2',
            100: '#ffdde1',
            200: '#ffc0c8',
            300: '#ff94a2',
            400: '#ff576d',
            500: '#f42542',
            600: '#CE1126',
            700: '#ad0d20',
            800: '#8f0f1f',
            900: '#781320',
          },
          yellow: {
            50: '#fefce8',
            100: '#fef9c3',
            200: '#fef08a',
            300: '#fde047',
            400: '#FCD116',
            500: '#eab308',
            600: '#ca8a04',
            700: '#a16207',
            800: '#854d0e',
            900: '#713f12',
          },
        },
        surface: {
          DEFAULT: 'var(--surface)',
          raised: 'var(--surface-raised)',
          sunken: 'var(--surface-sunken)',
        },
        border: {
          DEFAULT: 'var(--border)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sm: '8px',
        md: '14px',
        lg: '22px',
        xl: '32px',
      },
      backdropBlur: {
        backdrop: '14px',
        glass: '24px',
      },
    },
  },
  plugins: [flowbitePlugin],
};
