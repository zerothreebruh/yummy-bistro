/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        terracotta: '#A0522D',
        'warm-charcoal': '#4A1C1C',
        'warm-cream': '#F6F1E7',
        'warm-gold': '#B88B4A',
      },
      borderColor: {
        terracotta: '#A0522D',
      },
    },
  },
  plugins: [],
}