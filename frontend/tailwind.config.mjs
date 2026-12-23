/** @type {import('tailwindcss').Config} */
const config = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: 'var(--vc-brand)',
          primary: 'var(--vc-brand-primary)',
          hover: 'var(--vc-brand-hover)',
          active: 'var(--vc-brand-active)',
          subtle: 'var(--vc-brand-subtle)',
          border: 'var(--vc-brand-border)',
          text: 'var(--vc-brand-text)',
          50: '#effbf5',
          100: '#d9f5e6',
          200: '#b5ead0',
          300: '#82d9b2',
          400: '#45c08b',
          500: '#15965b',
          600: '#0f7a49',
          700: '#0c643c',
          800: '#0b5031',
          900: '#094128',
        },
        surface: {
          canvas: 'var(--vc-surface-canvas)',
          DEFAULT: 'var(--vc-surface-default)',
          raised: 'var(--vc-surface-raised)',
          muted: 'var(--vc-surface-muted)',
          sunken: 'var(--vc-surface-sunken)',
          inverse: 'var(--vc-surface-inverse)',
        },
        content: {
          DEFAULT: 'var(--vc-content-primary)',
          primary: 'var(--vc-content-primary)',
          strong: 'var(--vc-content-strong)',
          secondary: 'var(--vc-content-secondary)',
          muted: 'var(--vc-content-muted)',
          inverse: 'var(--vc-content-inverse)',
        },
        line: {
          DEFAULT: 'var(--vc-border-default)',
          subtle: 'var(--vc-border-subtle)',
          strong: 'var(--vc-border-strong)',
        },
        feedback: {
          success: 'var(--vc-success-text)',
          'success-bg': 'var(--vc-success-bg)',
          warning: 'var(--vc-warning-text)',
          'warning-bg': 'var(--vc-warning-bg)',
          danger: 'var(--vc-danger-text)',
          'danger-bg': 'var(--vc-danger-bg)',
          info: 'var(--vc-info-text)',
          'info-bg': 'var(--vc-info-bg)',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['var(--font-manrope)', 'Manrope', 'var(--font-inter)', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: 'var(--vc-shadow-sm)',
        'card-hover': 'var(--vc-shadow-md)',
        modal: 'var(--vc-shadow-lg)',
        brand: 'var(--vc-shadow-brand)',
      },
      borderRadius: {
        card: 'var(--vc-radius-card)',
      },
      maxWidth: {
        web: 'var(--vc-web-container-max)',
        'web-wide': 'var(--vc-web-container-wide)',
      },
      zIndex: {
        sticky: 'var(--vc-z-sticky)',
        header: 'var(--vc-z-header)',
        sidebar: 'var(--vc-z-sidebar)',
        dropdown: 'var(--vc-z-dropdown)',
        modal: 'var(--vc-z-modal)',
        toast: 'var(--vc-z-toast)',
      },
    },
  },
  plugins: [],
};

export default config;
