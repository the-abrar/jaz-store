import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#0A0E1A',
        surface: '#121829',
        accent: '#2F6BFF',
        hover: '#6C9CFF',
        text: '#FFFFFF',
        muted: '#8A93A6',
        border: 'rgba(255, 255, 255, 0.10)',
        input: 'rgba(255, 255, 255, 0.08)',
        glow: 'rgba(47, 107, 255, 0.35)',
      },
      borderRadius: {
        sm: '8px',
        md: '14px',
        card: '22px',
        pill: '9999px',
      },
      boxShadow: {
        glass: '0 4px 30px rgba(0, 0, 0, 0.40)',
        card: '0 12px 40px rgba(0, 0, 0, 0.50)',
        accent: '0 0 48px rgba(47, 107, 255, 0.25)',
      },
      backdropBlur: {
        xs: '2px',
      },
      fontFamily: {
        sans: ['var(--font-jaz)'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'scale-in': 'scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.92)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '0.85' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
