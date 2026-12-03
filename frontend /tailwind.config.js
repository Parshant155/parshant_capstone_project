/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: { boxShadow: { card: '0 4px 24px -8px rgba(30,64,175,0.14)' } } },
  plugins: [],
};
