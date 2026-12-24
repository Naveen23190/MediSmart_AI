/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#ecfeff',
          100: '#cffafe',
          200: '#a5f3fc',
          300: '#67e8f9',
          400: '#22d3ee',
          500: '#06b6d4',
          600: '#0891b2',
          700: '#0e7490',
          800: '#155e75',
          900: '#164e63'
        },
        teal: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a'
        }
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif']
      },
      boxShadow: {
        '3d': '0 1px 1px rgba(15, 23, 42, 0.05), 0 4px 8px -2px rgba(8, 145, 178, 0.18), 0 12px 24px -6px rgba(8, 145, 178, 0.18)',
        '3d-lg': '0 2px 2px rgba(15, 23, 42, 0.06), 0 10px 20px -4px rgba(8, 145, 178, 0.22), 0 24px 48px -12px rgba(8, 145, 178, 0.28)',
        '3d-inset': 'inset 0 1px 0 rgba(255, 255, 255, 0.6), inset 0 -2px 6px rgba(15, 23, 42, 0.06)',
        'glow': '0 0 0 1px rgba(34, 211, 238, 0.3), 0 8px 30px -6px rgba(34, 211, 238, 0.55)'
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem'
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' }
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 0 0 rgba(34, 211, 238, 0.5)' },
          '50%': { opacity: '0.85', boxShadow: '0 0 0 12px rgba(34, 211, 238, 0)' }
        },
        'gradient-shift': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' }
        },
        blob: {
          '0%, 100%': { transform: 'translate(0px, 0px) scale(1)' },
          '33%': { transform: 'translate(30px, -40px) scale(1.1)' },
          '66%': { transform: 'translate(-20px, 20px) scale(0.95)' }
        }
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'gradient-shift': 'gradient-shift 8s ease infinite',
        blob: 'blob 14s ease-in-out infinite'
      }
    }
  },
  plugins: []
}
