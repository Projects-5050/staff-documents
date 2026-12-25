/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans Arabic"', '"Segoe UI"', 'system-ui', 'sans-serif'],
      },
      colors: {
        status: {
          valid: '#16a34a',
          warning: '#f59e0b',
          urgent: '#dc2626',
          expired: '#7f1d1d',
        },
      },
    },
  },
  plugins: [],
};
