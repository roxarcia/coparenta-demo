/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        title: ['"Helios Extended"', '"Syne"', '"Montserrat"', 'sans-serif'],
        body: ['"Cocomat Pro"', '"Plus Jakarta Sans"', '"DM Sans"', 'sans-serif'],
        sans: ['"Cocomat Pro"', '"Plus Jakarta Sans"', '"DM Sans"', 'sans-serif'],
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
        signature: ['"Dancing Script"', '"Brush Script MT"', 'cursive'],
      },
      colors: {
        'brand-emerald': '#6CB892',
        'brand-pine': '#4F9975',
        'brand-mint': '#8ACDAB',
        'brand-steel': '#969696',
        'brand-silver': '#DCDCDC',
        'brand-white': '#FEFFFE',
        brand: {
          emerald: '#6CB892',
          pine: '#4F9975',
          mint: '#8ACDAB',
          steel: '#969696',
          silver: '#DCDCDC',
          white: '#FEFFFE',
        },
      },
    },
  },
  plugins: [],
};
