/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      colors: {
        peacock: {
          50: '#e6f7f7',
          100: '#cceeee',
          200: '#99dddd',
          300: '#66cccc',
          400: '#33bbbb',
          500: '#00aaaa',
          600: '#008888',
          700: '#006666',
          800: '#004444',
          900: '#002222',
        },
      },
    },
  },
  plugins: [],
}