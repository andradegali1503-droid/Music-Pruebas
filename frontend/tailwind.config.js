/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        display: ['var(--text-display)', { lineHeight: '1.05', letterSpacing: '-0.02em' }],
        h2: ['var(--text-h2)', { lineHeight: '1.12', letterSpacing: '-0.015em' }],
        h3: ['var(--text-h3)', { lineHeight: '1.22' }],
      },
      colors: {
        paper: 'rgb(var(--bg-paper-rgb) / <alpha-value>)',
        elevated: 'rgb(var(--bg-elevated-rgb) / <alpha-value>)',
        surface: 'rgb(var(--bg-surface-rgb) / <alpha-value>)',
        ink: 'rgb(var(--text-ink-rgb) / <alpha-value>)',
        muted: 'rgb(var(--text-muted-rgb) / <alpha-value>)',
        hairline: 'rgb(var(--border-hairline-rgb) / <alpha-value>)',
        accent: 'rgb(var(--accent-primary-rgb) / <alpha-value>)',
        'accent-hover': 'rgb(var(--accent-hover-rgb) / <alpha-value>)',
        'on-accent': 'rgb(var(--on-accent-rgb) / <alpha-value>)',
        studio: 'rgb(var(--accent-secondary-rgb) / <alpha-value>)',
      },
      borderRadius: {
        card: 'var(--radius-card)',
        media: 'var(--radius-media)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        player: 'var(--shadow-player)',
      },
    },
  },
  plugins: [],
};
