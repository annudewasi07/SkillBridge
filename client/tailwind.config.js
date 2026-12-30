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
          DEFAULT: '#2563EB',
          dark: '#1D4ED8',
          sky: '#0EA5E9',
          cyan: '#06B6D4',
          light: '#EFF6FF',
        },
        success: '#10B981',
        bgMain: '#F8FBFF',
        card: '#FFFFFF',
        borderLine: '#E2E8F0',
        textMain: '#0F172A',
        textMuted: '#64748B',
      },
      borderRadius: {
        '24px': '24px',
        '3xl': '24px',
      },
      boxShadow: {
        'apple': '0 4px 20px -2px rgba(37, 99, 235, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04)',
        'apple-hover': '0 12px 30px -4px rgba(37, 99, 235, 0.15), 0 4px 12px -2px rgba(0, 0, 0, 0.06)',
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
