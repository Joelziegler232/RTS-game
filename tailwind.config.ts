import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

const config: Config = {
  darkMode: 'class', // un solo tema: no depende del modo oscuro del sistema
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        'wood-dark': '#1c130d',
        wood: '#3a2618',
        parchment: '#f0e0bd',
        ink: '#2b1b10',
        gold: '#d9a441',
        heraldic: '#9b2d20',
        forest: '#4d6b35',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        body: ['var(--font-body)', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [animate],
};
export default config;
