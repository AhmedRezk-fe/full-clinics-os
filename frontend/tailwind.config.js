/** @type {import('tailwindcss').Config} */
// Tailwind setup — R1 redesign (prototype inspection 2e7bd626).
// Tokens only — colors come from CSS variables in globals.css, never hardcoded.
// Content MUST scan ./features/** — every feature component lives there.
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './features/**/*.{js,ts,jsx,tsx}',
    './lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary)',
        'primary-foreground': 'var(--color-primary-foreground)',
        violet: 'var(--color-violet)',
        blue: 'var(--color-blue)',
        accent: 'var(--color-accent)',
        surface: 'var(--color-surface)',
        card: 'var(--color-surface)',
        background: 'var(--color-background)',
        foreground: 'var(--color-foreground)',
        ink: 'var(--color-ink)',
        grey: 'var(--color-grey)',
        muted: 'var(--color-muted)',
        'muted-foreground': 'var(--color-muted-foreground)',
        border: 'var(--color-border)',
        ring: 'var(--color-ring)',
        destructive: 'var(--color-destructive)',
        wash: 'var(--color-wash)',
        lav: 'var(--color-lav)',
        lav2: 'var(--color-lav2)',
        pink: 'var(--color-pink)',
        navy: 'var(--color-navy)',
        'pink-wash': 'var(--color-pink-wash)',
        'blue-wash': 'var(--color-blue-wash)',
        success: 'var(--color-success)',
        'success-bg': 'var(--color-success-bg)',
        warning: 'var(--color-warning)',
        'warning-bg': 'var(--color-warning-bg)',
      },
      fontFamily: {
        sans: ['var(--font-plex)', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        card: 'var(--radius-card)',
        pill: '999px',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        violet: 'var(--shadow-violet)',
        glass: 'var(--glass-shadow)',
      },
      // Motion tokens (§4): dashboard hover 150–250ms ease-out.
      transitionDuration: {
        hover: '200ms',
        fast: '150ms',
        slow: '250ms',
        marketing: '700ms',
      },
      transitionTimingFunction: {
        'ease-out': 'ease-out',
      },
      backdropBlur: {
        glass: 'var(--glass-blur)',
      },
    },
  },
  plugins: [],
};
