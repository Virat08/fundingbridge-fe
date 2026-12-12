/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#F0F4F9',
          100: '#DCE5F0',
          200: '#B8C9DF',
          500: '#2E537A',
          700: '#203F60',
          800: '#142B45',
          900: '#0E1F34',
          950: '#0B1929',
        },
        gold: {
          50: '#FDF9EE',
          100: '#FAEFCE',
          300: '#F3D58B',
          400: '#E4BD69',
          500: '#D9AD55',
          600: '#B88D38',
          700: '#8F6A23',
        },
        ink: {
          primary: '#172B43',
          secondary: '#6B7788',
        },
        canvas: '#F5F7FA',
        hairline: '#E7ECF2',
        semantic: {
          success: '#159B72',
          warning: '#E6A23C',
          danger: '#DC5656',
          info: '#3288C7',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['Cinzel', 'Georgia', 'serif'],
      },
      boxShadow: {
        '2xs': '0 1px 1px 0 rgb(11 25 41 / 0.03)',
        xs: '0 1px 2px 0 rgb(11 25 41 / 0.05)',
        card: '0 1px 3px 0 rgb(11 25 41 / 0.04), 0 1px 2px -1px rgb(11 25 41 / 0.03)',
        'card-hover': '0 12px 28px -8px rgb(11 25 41 / 0.09), 0 4px 10px -4px rgb(11 25 41 / 0.04)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
