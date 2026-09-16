/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          // Matches --app-accent in index.css and ReferenceComponents.tsx — the single
          // canonical accent used across the whole app (HomeDesktop, embedded chat, and
          // every legacy screen that still reads the `primary` token).
          DEFAULT: '#df3f82',
          hover: '#c72f6d',
        },
        background: {
          DEFAULT: '#140E15', // Deep dark plum/black
          card: '#291825',    // Slightly lighter card background
          modal: '#5F1433'    // The deep magenta used for the modals
        },
        surface: {
          light: '#362330', // Unselected tags, inputs
          dark: '#1C151D'
        },
        text: {
          primary: '#FFFFFF',
          secondary: '#A19BA0',
          accent: '#df3f82'
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'], // Assuming Inter, could be Roboto/Outfit
      },
      boxShadow: {
        'glow-primary': '0 0 15px rgba(223, 63, 130, 0.4)',
        'glow-primary-lg': '0 0 25px rgba(223, 63, 130, 0.6)',
      }
    },
  },
  plugins: [],
}
