import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: '#06111F',
        'navy-secondary': '#0B1F33',
        gold: '#D9A441',
        'gold-bright': '#F2B84B',
        white: '#F5F5F5',
        'gray-light': '#AAB3BF',
        green: '#38A169',
        red: '#E05252',
        orange: {
          400: '#FB923C',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderColor: {
        DEFAULT: 'rgba(255,255,255,0.08)',
      },
      backgroundOpacity: {
        8: '0.08',
      },
    },
  },
  plugins: [],
};

export default config;
