import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://www.inthevineclub.com',
  output: 'static',
  adapter: cloudflare({ imageService: 'compile' }),
  integrations: [mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
});
