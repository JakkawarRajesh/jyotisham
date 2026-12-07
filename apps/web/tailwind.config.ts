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
          page: '#f7f4ee',
          card: '#fdfbf7',
          raised: '#efe9df',
          ink: '#1f1b16',
          secondary: '#5e554a',
          muted: '#6d655a',
          accent: '#9a3412',
          accentHover: '#7c2d12',
        },
      },
    },
  },
  plugins: [],
};

export default config;
