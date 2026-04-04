
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        'brand-dark': '#0f172a',
        'brand-primary': '#2563eb',
        'brand-accent': '#3b82f6',
        'surface-light': '#f8fafc',
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
        'glow': '0 4px 20px 0px rgba(59, 130, 246, 0.3)',
        'glow-red': '0 4px 20px 0px rgba(220, 38, 38, 0.3)',
      }
    },
  },
  plugins: [],
}
