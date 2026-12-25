/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        noel: { DEFAULT: '#B91C1C', dark: '#991B1B', light: '#FEE2E2' },
        pine: { DEFAULT: '#14532D', light: '#DCFCE7' },
        studio: '#F5F5F5',
        ink: '#111111',
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'Inter', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      keyframes: {
        heartPop: { '0%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.45)' }, '70%': { transform: 'scale(0.9)' }, '100%': { transform: 'scale(1)' } },
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideDown: { from: { opacity: 0, transform: 'translateY(-8px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        slideLeft: { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        floatY: { '0%,100%': { transform: 'translateY(0) rotate(var(--r,0deg))' }, '50%': { transform: 'translateY(-12px) rotate(var(--r,0deg))' } },
      },
      animation: {
        heartPop: 'heartPop .45s ease-out',
        fadeIn: 'fadeIn .25s ease-out',
        slideDown: 'slideDown .25s ease-out',
        slideLeft: 'slideLeft .3s ease-out',
        floatY: 'floatY 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
