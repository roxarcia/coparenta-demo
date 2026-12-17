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
        'brand-emerald': 'rgb(var(--color-brand-emerald) / <alpha-value>)',
        'brand-pine': 'rgb(var(--color-brand-pine) / <alpha-value>)',
        'brand-pine-dark': 'rgb(var(--color-brand-pine-dark) / <alpha-value>)',
        'brand-mint': 'rgb(var(--color-brand-mint) / <alpha-value>)',
        'brand-steel': 'rgb(var(--color-brand-steel) / <alpha-value>)',
        'brand-silver': 'rgb(var(--color-brand-silver) / <alpha-value>)',
        'brand-surface': 'rgb(var(--color-brand-surface) / <alpha-value>)',
        'brand-soft': 'rgb(var(--color-brand-soft) / <alpha-value>)',
        'brand-tint': 'rgb(var(--color-brand-tint) / <alpha-value>)',
        'brand-white': 'rgb(var(--color-brand-white) / <alpha-value>)',
        brand: {
          emerald: 'rgb(var(--color-brand-emerald) / <alpha-value>)',
          pine: 'rgb(var(--color-brand-pine) / <alpha-value>)',
          'pine-dark': 'rgb(var(--color-brand-pine-dark) / <alpha-value>)',
          mint: 'rgb(var(--color-brand-mint) / <alpha-value>)',
          steel: 'rgb(var(--color-brand-steel) / <alpha-value>)',
          silver: 'rgb(var(--color-brand-silver) / <alpha-value>)',
          surface: 'rgb(var(--color-brand-surface) / <alpha-value>)',
          soft: 'rgb(var(--color-brand-soft) / <alpha-value>)',
          tint: 'rgb(var(--color-brand-tint) / <alpha-value>)',
          white: 'rgb(var(--color-brand-white) / <alpha-value>)',
        },
      },
    },
  },
  plugins: [],
};
