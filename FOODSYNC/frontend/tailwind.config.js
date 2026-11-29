/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#234E3A',
          hover: '#193B2B',
        },
        secondary: '#DCE9DF',
        accent: '#D6A85C',
        background: '#F7F8F5',
        surface: '#FFFFFF',
        ink: {
          primary: '#202923',
          secondary: '#68736C',
        },
        border: '#E5E9E3',
        status: {
          success: '#3D805A',
          warning: '#C28A35',
          danger: '#B94D4D',
          info: '#557DA8',
        },
      },
      fontFamily: {
        sans: ['"DM Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(32, 41, 35, 0.04), 0 1px 3px rgba(32, 41, 35, 0.03)',
        elevated: '0 8px 24px rgba(32, 41, 35, 0.08)',
      },
    },
  },
  plugins: [],
};
