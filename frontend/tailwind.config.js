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
        navy: {
          950: '#0E1826',
          900: '#142235',
          800: '#1B2D45',
          700: '#243B59',
          600: '#334E73'
        },
        accent: {
          50: '#FFF5EE',
          100: '#FFE8D6',
          200: '#FDCEAC',
          300: '#F9AD78',
          400: '#F19252',
          500: '#E67E35',
          600: '#D16A22',
          700: '#AE5317',
          800: '#8B4214',
          900: '#713714'
        },
        canvas: '#F7F8FA',
        erp: {
          bg: '#F7F8FA',
          sidebar: '#142235',
          sidebarHover: '#1B2D45',
          sidebarActive: '#213652',
          sidebarBorder: '#223650',
          orange: '#E67E35',
          orangeDark: '#D16A22',
          navy: '#142235',
          charcoal: '#1E293B'
        }
      },
      boxShadow: {
        'erp-card': '0 1px 2px 0 rgba(15, 23, 42, 0.05), 0 1px 1px -1px rgba(15, 23, 42, 0.03)',
        'erp-elevated': '0 4px 12px -2px rgba(20, 34, 53, 0.08), 0 2px 4px -2px rgba(20, 34, 53, 0.04)',
        'orange-focus': '0 0 0 3px rgba(230, 126, 53, 0.2)'
      }
    }
  },
  plugins: []
};
