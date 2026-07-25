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
          DEFAULT: '#D8417A',
          hover: '#c4376b',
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
          accent: '#D8417A'
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'], // Assuming Inter, could be Roboto/Outfit
      },
      boxShadow: {
        'glow-primary': '0 0 15px rgba(216, 65, 122, 0.4)',
        'glow-primary-lg': '0 0 25px rgba(216, 65, 122, 0.6)',
      }
    },
  },
  plugins: [],
}
