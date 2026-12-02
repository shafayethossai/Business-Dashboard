/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        // Hind Siliguri loaded via Google Fonts in index.html
        sans: ['Hind Siliguri', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
