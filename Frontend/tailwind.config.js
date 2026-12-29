/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      /* ── DESIGN.md Apple System Tokens ── */
      colors: {
        primary: '#0066cc',
        'primary-focus': '#0071e3',
        'primary-on-dark': '#2997ff',
        ink: '#1d1d1f',
        'ink-muted-80': '#333333',
        'ink-muted-48': '#7a7a7a',
        'body-muted': '#cccccc',
        canvas: '#ffffff',
        'canvas-parchment': '#f5f5f7',
        'surface-pearl': '#fafafc',
        'surface-tile-1': '#272729',
        'surface-tile-2': '#2a2a2c',
        'surface-tile-3': '#252527',
        'surface-black': '#000000',
        'surface-chip': '#d2d2d7',
        hairline: '#e0e0e0',
        'divider-soft': '#f0f0f0',
        danger: '#ff3b30',
        success: '#34c759',
        warning: '#ff9f0a',

        /* Back-compat semantic aliases mapped strictly to Apple tokens */
        brand: {
          DEFAULT: '#0066cc',
          bright: '#2997ff',
          deep: '#0055aa',
          soft: 'rgba(0, 102, 204, 0.1)',
          glow: 'rgba(41, 151, 255, 0.25)',
        },
        obsidian: {
          950: '#000000',
          900: '#161617',
          850: '#1d1d1f',
          800: '#272729',
          700: '#333336',
        },
        mineral: {
          0: '#ffffff',
          50: '#f5f5f7',
          100: '#f0f0f2',
          200: '#e0e0e0',
          300: '#d2d2d7',
          400: '#86868b',
          500: '#6e6e73',
          600: '#424245',
          700: '#333333',
          900: '#1d1d1f',
        },
        amber: {
          signal: '#ff9f0a',
        },
      },
      fontFamily: {
        sans: ['"SF Pro Text"', '"SF Pro Display"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Inter', 'sans-serif'],
        display: ['"SF Pro Display"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Inter', 'sans-serif'],
        mono: ['"SF Mono"', '"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        xs: '5px',
        sm: '8px',
        md: '11px',
        lg: '18px',
        xl: '24px',
        '2xl': '30px',
        pill: '9999px',
      },
      boxShadow: {
        product: '3px 5px 30px rgba(0, 0, 0, 0.22)',
        soft: '0 1px 0 rgba(0, 0, 0, 0.08)',
        sheet: '0 -12px 44px rgba(0, 0, 0, 0.14)',
        'glass-light': '0 10px 36px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.04)',
        'glass-dark': '0 24px 64px rgba(0, 0, 0, 0.55), 0 1px 0 rgba(255, 255, 255, 0.08) inset',
      },
      screens: {
        xs: '420px',
        sm: '640px',
        tablet: '734px',
        md: '834px',
        lg: '1068px',
        xl: '1440px',
      },
      transitionTimingFunction: {
        apple: 'cubic-bezier(0.22, 1, 0.36, 1)',
        spring: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
