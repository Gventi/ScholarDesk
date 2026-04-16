/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/renderer/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        scholar: {
          navy: '#1B2A4A',
          'navy-light': '#6B9BD2',
          gold: '#C9A84C',
          'gold-dark': '#8B6914',
          'gold-light': '#D4A843',
          cream: '#FAF8F5',
          sage: '#6B8F71',
          crimson: '#B85450',
          surface: '#FFFFFF',
          border: '#E5E5E3',
          'dark-bg': '#1A1A1E',
          'dark-surface': '#252529',
          'dark-border': '#3A3A3E'
        }
      },
      fontFamily: {
        serif: ['"Source Serif 4"', '"Crimson Pro"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      }
    }
  },
  plugins: []
}
