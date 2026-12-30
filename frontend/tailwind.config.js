/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', '"Noto Sans Tamil"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Outfit"', '"Plus Jakarta Sans"', '"Noto Sans Tamil"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        tamil: ['"Noto Sans Tamil"', '"Plus Jakarta Sans"', 'sans-serif']
      },
      colors: {
        saas: {
          bg: '#0B0E14',
          sidebar: '#10141D',
          card: '#171D28',
          primary: '#FF7134',
          secondary: '#FF965E',
          text: '#F5F7FA',
          muted: '#929BAC',
          success: '#28C78A',
          warning: '#F5B942',
          border: '#252D3A'
        },
        navy: {
          950: '#0B0E14',
          900: '#10141D',
          800: '#171D28',
          700: '#252D3A',
          600: '#334E73'
        },
        accent: {
          50: '#FFF5EE',
          100: '#FFE8D6',
          200: '#FDCEAC',
          300: '#FF965E',
          400: '#FF8147',
          500: '#FF7134',
          600: '#E0581E',
          700: '#B84010',
          800: '#8B2E09',
          900: '#6B2204'
        },
        canvas: '#0B0E14',
        erp: {
          bg: '#0B0E14',
          sidebar: '#10141D',
          sidebarHover: '#171D28',
          sidebarActive: '#252D3A',
          sidebarBorder: '#252D3A',
          orange: '#FF7134',
          orangeDark: '#E0581E',
          navy: '#10141D',
          charcoal: '#171D28'
        }
      },
      boxShadow: {
        'saas-card': '0 1px 3px 0 rgba(0, 0, 0, 0.2), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
        'saas-glow': '0 0 15px -3px rgba(255, 113, 52, 0.25)',
        'erp-card': '0 1px 2px 0 rgba(0, 0, 0, 0.2)',
        'erp-elevated': '0 4px 12px -2px rgba(0, 0, 0, 0.3)',
        'orange-focus': '0 0 0 3px rgba(255, 113, 52, 0.25)'
      }
    }
  },
  plugins: []
};

