/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#ff3c6e',
          hover: '#e02d5d',
        },
        dark: {
          DEFAULT: '#0a0a0f',
          card: '#111118',
          border: '#1e1e2a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
