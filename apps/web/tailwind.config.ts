import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-instrument)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-newsreader)', 'Georgia', 'serif'],
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'monospace'],
      },
      colors: {
        parchment: {
          page: '#f5f4f0',
          card: '#fffefa',
          raised: '#edeae3',
          ink: '#161c34',
          secondary: '#424960',
          muted: '#606579',
          accent: '#944414',
          accentHover: '#753006',
        },
      },
    },
  },
  plugins: [],
};

export default config;
