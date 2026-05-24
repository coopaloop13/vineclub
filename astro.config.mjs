import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://www.inthevineclub.com',
  output: 'static',
  vite: {
    plugins: [tailwindcss()],
  },
});
