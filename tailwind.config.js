export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
    './smiles_voice_first_stem_notation_canvas.tsx',
  ],
  theme: {
    extend: {
      colors: {
        alabaster: '#F7F6F0',
        sage: '#DDE8D5',
        lime: '#D7ED9A',
        charcoal: '#20231E',
        muted: '#4E5349',
        problem: '#B9382C',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        serif: ['Instrument Serif', 'Georgia', 'Times New Roman', 'serif'],
        math: ['STIX Two Text', 'Latin Modern Math', 'Cambria Math', 'Georgia', 'serif'],
        mono: ['Geist Mono', 'JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
