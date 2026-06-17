/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#1e40af',
        'primary-hover': '#1d4ed8',
        'primary-light': '#eff6ff',
        accent: '#3b82f6',
        'neutral-dark': '#0f172a',
        'neutral-muted': '#475569',
        'border-custom': '#cbd5e1',
      },
    },
  },
  plugins: [],
}
