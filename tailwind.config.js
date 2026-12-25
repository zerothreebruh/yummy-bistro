/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './public/**/*.html',
    './public/app.js',
    './frontend/index.html',
    './frontend/src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      fontSize: {
        'display-l': ['64px', { lineHeight: '66px', letterSpacing: '-0.6px' }],
        'display-s': ['42px', { lineHeight: '46px', letterSpacing: '-0.4px' }],
        'display-m': ['50px', { lineHeight: '54px', letterSpacing: '-0.4px' }],
        'headline-l': ['34px', { lineHeight: '40px' }],
        'headline-m': ['28px', { lineHeight: '36px' }],
        'headline-s': ['24px', { lineHeight: '32px' }],
        'title-l': ['22px', { lineHeight: '28px' }],
        'title-m': ['16px', { lineHeight: '24px', letterSpacing: '0.15px' }],
        'title-s': ['14px', { lineHeight: '20px', letterSpacing: '0.1px' }],
        'body-l': ['16px', { lineHeight: '24px', letterSpacing: '0.5px' }],
        'body-m': ['14px', { lineHeight: '20px', letterSpacing: '0.25px' }],
        'body-s': ['12px', { lineHeight: '16px', letterSpacing: '0.4px' }],
        'label-l': ['14px', { lineHeight: '20px', letterSpacing: '0.1px' }],
        'label-m': ['12px', { lineHeight: '16px', letterSpacing: '0.5px' }],
        'label-s': ['11px', { lineHeight: '16px', letterSpacing: '0.5px' }],
      },
      borderRadius: {
        'r-btn': '8px',
        'r-card': '12px',
        'r-panel': '16px',
        'r-hero': '28px',
      },
      colors: {
        cream: { DEFAULT: '#F6F1E7', dark: '#EDE5D5', card: '#FAF7F1' },
        bordeaux: { DEFAULT: '#6B2737', dark: '#521C29', light: '#873448' },
        olive: { DEFAULT: '#3D4F3D', dark: '#2D3B2D', light: '#526952' },
        charcoal: { DEFAULT: '#2C2623', muted: '#5E554F' },
        gold: '#B88B4A',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Archivo"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
