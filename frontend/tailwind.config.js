/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          emerald: '#00E6A0',
          emeraldDark: '#00B880',
          emeraldGlow: '#2AF5B8',
          cyan: '#06B6D4',
          navy: '#060B12',
          panel: '#0B131E',
          panelAlt: '#101A28',
          border: 'rgba(148, 163, 184, 0.14)',
        },
        hazard: {
          fire: '#EF4444',
          smoke: '#94A3B8',
          warn: '#F59E0B',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'emerald-glow': '0 0 28px rgba(22, 224, 136, 0.28)',
        'fire-glow': '0 0 24px rgba(239, 68, 68, 0.32)',
        'glass': '0 20px 50px rgba(2, 6, 23, 0.45)',
      },
      backgroundImage: {
        'grid-dark':
          'linear-gradient(to right, rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.06) 1px, transparent 1px)',
        'grid-light':
          'linear-gradient(to right, rgba(15,23,42,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.05) 1px, transparent 1px)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'scan': 'scan 3.2s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        scan: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(200%)' },
        },
      },
    },
  },
  plugins: [],
};

