/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './index.tsx',
    './App.tsx',
    './components/**/*.{ts,tsx,js,jsx}',
    './utils/**/*.{ts,tsx,js,jsx,mjs}',
    './data/**/*.{ts,tsx,js,jsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['MyCustomTitle', 'Songti SC', 'Noto Serif SC', 'serif'],
        sans: ['MyCustomBody', 'PingFang SC', 'Noto Sans SC', 'sans-serif'],
        mono: ['MyCustomMono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      colors: {
        bg: 'rgb(var(--c-bg) / <alpha-value>)',
        paper: 'rgb(var(--c-paper) / <alpha-value>)',
        'paper-dark': 'rgb(var(--c-paper-dark) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        'brand-accent': 'rgb(var(--c-accent) / <alpha-value>)',
        'brand-rust': 'rgb(var(--c-stone-500) / <alpha-value>)',
        'brand-brown': 'rgb(var(--c-stone-500) / <alpha-value>)',
        'brand-blue': '#aec9d9',
        stone: {
          50: 'rgb(var(--c-stone-50) / <alpha-value>)',
          100: 'rgb(var(--c-stone-100) / <alpha-value>)',
          200: 'rgb(var(--c-stone-200) / <alpha-value>)',
          300: 'rgb(var(--c-stone-300) / <alpha-value>)',
          400: 'rgb(var(--c-stone-400) / <alpha-value>)',
          500: 'rgb(var(--c-stone-500) / <alpha-value>)',
          600: 'rgb(var(--c-stone-600) / <alpha-value>)',
          700: 'rgb(var(--c-stone-700) / <alpha-value>)',
          800: 'rgb(var(--c-stone-800) / <alpha-value>)',
          900: 'rgb(var(--c-stone-900) / <alpha-value>)',
          950: 'rgb(var(--c-stone-950) / <alpha-value>)',
        },
      },
    },
  },
  plugins: [],
};
