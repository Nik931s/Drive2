/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
colors: {
  canvas: '#1A1B1E',        // page background (dark grey)
  surface: '#25262B',       // cards, panels
  surfaceHi: '#2E3036',     // hovered/raised surfaces
  line: '#3A3C43',          // borders
  ink: '#F2F1EE',           // main text (now LIGHT)
  inkSoft: '#A3A5AD',       // secondary text
  accent: {
    DEFAULT: '#D9480F',     // deeper orange
    hover: '#F05A14',       // lighter on hover, which reads better on dark
    soft: '#3A2216',        // subtle orange tint for backgrounds
  },
  volt: '#C6F432',          // still works great as a pop colour on dark
  success: '#2FBF84',
  danger: '#F0524A',

  // legacy aliases
  concrete: '#1A1B1E',
  concreteDark: '#25262B',
  chrome: '#A3A5AD',
  amber: '#D9480F',
  amberDeep: '#F05A14',
  green: '#2FBF84',
  greenLight: '#3FD197',
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        body: ['var(--font-body)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      borderRadius: {
        card: '1.25rem',
        pill: '999px',
      },
      boxShadow: {
  card: '0 1px 2px rgba(0,0,0,.4), 0 8px 24px rgba(0,0,0,.35)',
  lift: '0 2px 4px rgba(0,0,0,.5), 0 16px 40px rgba(0,0,0,.55)',
},
    },
  },
  plugins: [],
};
