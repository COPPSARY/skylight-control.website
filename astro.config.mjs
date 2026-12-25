import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// For a custom domain: set `site` to it, set `base` to '/', and add public/CNAME. The address is nowhere else in the code.
export default defineConfig({
  site: 'https://coppsary.github.io',
  base: '/skylight-control.website',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
});
