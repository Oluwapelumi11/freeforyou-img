// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://img.freeforyou.tools',
  trailingSlash: 'always',
  integrations: [sitemap()],
  vite: {
    // Keep scripts in files: the Content-Security-Policy in public/_headers forbids inline ones.
    build: { assetsInlineLimit: 0 },
    worker: { format: 'es' },
    optimizeDeps: { exclude: ['@jsquash/jpeg'] },
  },
});
