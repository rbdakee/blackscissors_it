import type { Config } from 'tailwindcss';

// Бренд-токены продублированы как Tailwind-цвета (источник правды — :root в globals.css).
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: '#121212',
        elevated: '#1B1A18',
        concrete: '#2A2926',
        red: { DEFAULT: '#C8262A', bright: '#E23A2E', deep: '#8E1C1F' },
        cream: { DEFAULT: '#ECE6DA', dim: '#B7B0A2' },
        plaster: '#CFC9BE',
        chrome: '#C7CBD0',
        petrol: '#5E7E7B',
        leather: '#6E4A32',
        line: '#2E2C28',
      },
      fontFamily: {
        display: ['Archivo', 'sans-serif'],
        poster: ['"Bebas Neue"', 'sans-serif'],
        script: ['Caveat', 'cursive'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
