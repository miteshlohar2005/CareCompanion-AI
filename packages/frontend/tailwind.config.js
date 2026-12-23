import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const toPosixPath = (p) => p.replace(/\\/g, '/')

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    toPosixPath(path.join(__dirname, 'index.html')),
    toPosixPath(path.join(__dirname, 'src/**/*.{js,ts,jsx,tsx}')),
  ],
  theme: {
    extend: {
      colors: {
        // Primary Studio Brand Tokens
        forest: {
          50: '#F1F5F3',
          100: '#DEE8E2',
          200: '#BED2C7',
          300: '#92B2A2',
          400: '#648B79',
          500: '#416957',
          600: '#2A5041',
          700: '#1D463B',
          800: '#173D34',
          900: '#122F28',
          950: '#0B1E1A',
        },
        ivory: {
          50: '#F7F4EC',
          100: '#F2EDE3',
          200: '#EAE3D6',
          300: '#DED8CC',
          400: '#C9C0B0',
          500: '#B0A694',
          paper: '#FCFBF7',
        },
        sage: {
          50: '#F3F6F2',
          100: '#E7ECE5',
          200: '#D2DBD0',
          300: '#BCC9B9',
          400: '#A8B9A5',
          500: '#859B82',
          600: '#657C63',
          700: '#4F624D',
          800: '#404E3E',
          900: '#333F32',
          950: '#1B221B',
        },
        charcoal: {
          50: '#F4F5F4',
          100: '#E4E6E4',
          200: '#CBCFCB',
          300: '#A4AAA6',
          400: '#78817B',
          500: '#58625B',
          600: '#434B46',
          700: '#353C38',
          800: '#2B322E',
          900: '#242B27',
          950: '#161A18',
        },
        terracotta: {
          50: '#FAF2EE',
          100: '#F3E2DA',
          200: '#E7C5B6',
          300: '#D6A18C',
          400: '#C88971',
          500: '#B97860',
          600: '#9F614A',
          700: '#844E3B',
          800: '#6D4132',
          900: '#5A372B',
        },
        // Harmonized legacy scale aliases so existing components & tests stay intact
        teal: {
          50: '#F1F5F3',
          100: '#DEE8E2',
          200: '#BED2C7',
          300: '#92B2A2',
          400: '#648B79',
          500: '#2A5041',
          600: '#173D34',
          700: '#122F28',
          800: '#173D34',
          900: '#0F2620',
          950: '#0B1E1A',
        },
        navy: {
          50: '#F2EFE8',
          100: '#EAE5DA',
          200: '#DED8CC',
          300: '#BDB6A9',
          400: '#8A877F',
          500: '#5D645F',
          600: '#48504B',
          700: '#353C38',
          800: '#2B322E',
          900: '#242B27',
          950: '#161A18',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'Cambria', 'serif'],
        display: ['Newsreader', 'Georgia', 'Cambria', 'serif'],
      },
      boxShadow: {
        'soft': '0 1px 3px rgba(23, 61, 52, 0.05), 0 1px 2px rgba(23, 61, 52, 0.03)',
        'card': '0 2px 10px -2px rgba(36, 43, 39, 0.06), 0 1px 3px rgba(36, 43, 39, 0.04)',
        'elevated': '0 12px 32px -12px rgba(23, 61, 52, 0.14), 0 4px 12px -4px rgba(36, 43, 39, 0.06)',
      },
      keyframes: {
        breathe: {
          '0%, 100%': { transform: 'translateY(0px) scaleY(1)' },
          '50%': { transform: 'translateY(-1.8px) scaleY(1.012)' },
        },
        'blink-soft': {
          '0%, 92%, 100%': { transform: 'scaleY(1)' },
          '95%': { transform: 'scaleY(0.1)' },
          '98%': { transform: 'scaleY(1)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
      },
      animation: {
        'breathe': 'breathe 5.2s ease-in-out infinite',
        'blink-soft': 'blink-soft 6s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
