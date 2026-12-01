/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // new semantic tokens
        canvas: '#F7F5F0',      // page background
        surface: '#FFFFFF',     // cards
        line: '#E7E3DA',        // borders
        ink: '#0F0F12',
        inkSoft: '#5B5A63',
        accent: {
          DEFAULT: '#FF4D1C',   // bold "ignition" orange-red
          hover: '#E63E10',
          soft: '#FFE9E2',
        },
        volt: '#C6F432',        // secondary pop: "ending soon", highlights
        success: '#12875A',
        danger: '#D92D20',

        // legacy aliases so existing classes don't break; remove once migrated
        concrete: '#F7F5F0',
        concreteDark: '#E7E3DA',
        chrome: '#B8BCC0',
        amber: '#FF4D1C',
        amberDeep: '#E63E10',
        green: '#12875A',
        greenLight: '#18A06B',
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
        card: '0 1px 2px rgba(15,15,18,.04), 0 8px 24px rgba(15,15,18,.06)',
        lift: '0 2px 4px rgba(15,15,18,.06), 0 16px 40px rgba(15,15,18,.12)',
      },
    },
  },
  plugins: [],
};
