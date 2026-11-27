/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Libre Bodoni"', 'Georgia', 'serif'],
        sans: ['"Public Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      colors: {
        paper: 'var(--bg-paper)',
        surface: 'var(--bg-surface)',
        ink: 'var(--text-ink)',
        muted: 'var(--text-muted)',
        hairline: 'var(--border-hairline)',
        accent: 'var(--accent-ink)',
      },
    },
  },
  plugins: [],
};
