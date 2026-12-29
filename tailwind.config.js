/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // YapShap universal palette — values live in src/index.css (--ys-*).
        ys: {
          'bg': 'rgb(var(--ys-bg) / <alpha-value>)',
          'deep': 'rgb(var(--ys-deep) / <alpha-value>)',
          'wine': 'rgb(var(--ys-wine) / <alpha-value>)',
          'panel': 'rgb(var(--ys-panel) / <alpha-value>)',
          'surface': 'rgb(var(--ys-surface) / <alpha-value>)',
          'raised': 'rgb(var(--ys-raised) / <alpha-value>)',
          'header': 'rgb(var(--ys-header) / <alpha-value>)',
          'accent': 'rgb(var(--ys-accent) / <alpha-value>)',
          'accent-hover': 'rgb(var(--ys-accent-hover) / <alpha-value>)',
          'neon': 'rgb(var(--ys-neon) / <alpha-value>)',
          'border': 'rgb(var(--ys-border) / <alpha-value>)',
          'ring': 'rgb(var(--ys-ring) / <alpha-value>)',
          'light': 'rgb(var(--ys-light) / <alpha-value>)',
          'soft': 'rgb(var(--ys-soft) / <alpha-value>)',
          'dashed': 'rgb(var(--ys-dashed) / <alpha-value>)',
          'icon': 'rgb(var(--ys-icon) / <alpha-value>)',
          'muted': 'rgb(var(--ys-muted) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'rgb(var(--ys-accent) / <alpha-value>)',
          hover: 'rgb(var(--ys-accent-hover) / <alpha-value>)',
        },
        background: {
          DEFAULT: 'rgb(var(--ys-bg) / <alpha-value>)',
          card: 'rgb(var(--ys-wine) / <alpha-value>)',
          modal: 'rgb(var(--ys-surface) / <alpha-value>)',
        },
        surface: {
          light: 'rgb(var(--ys-panel) / <alpha-value>)',
          dark: 'rgb(var(--ys-deep) / <alpha-value>)',
        },
        text: {
          primary: '#FFFFFF',
          secondary: 'rgb(var(--ys-muted) / <alpha-value>)',
          accent: 'rgb(var(--ys-neon) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'], // Assuming Inter, could be Roboto/Outfit
      },
      boxShadow: {
        'glow-primary': '0 0 15px rgb(var(--ys-neon) / 0.4)',
        'glow-primary-lg': '0 0 25px rgb(var(--ys-neon) / 0.6)',
      }
    },
  },
  plugins: [],
}
