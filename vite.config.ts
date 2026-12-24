import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { Site } from './src/data/types';

/** Puts the title and description from site.json into index.html, and says which commit was built. */
function siteInfo(): Plugin {
  const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return {
    name: 'site-info',
    transformIndexHtml(html) {
      const site: Site = JSON.parse(readFileSync(new URL('./src/content/site.json', import.meta.url), 'utf8'));
      return html.replaceAll('%TITLE%', () => escape(site.seo.title)).replaceAll('%DESCRIPTION%', () => escape(site.seo.description)).replaceAll('%TAGLINE%', () => escape(site.tagline));
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ commit: process.env.GITHUB_SHA ?? 'local' }) });
    },
  };
}

// `vite build --mode embed` makes a build that runs from any folder, with hash routes.
export default defineConfig(({ mode }) => ({
  // BASE_PATH is the folder the site is served from, such as /wildlife-portfolio on GitHub Pages
  base: mode === 'embed' ? './' : `${process.env.BASE_PATH ?? ''}/`,
  plugins: [react(), tailwindcss(), siteInfo()],
  // The repository the control room saves to. On GitHub it is always the one being built.
  define: { __REPOSITORY__: JSON.stringify(process.env.GITHUB_REPOSITORY ?? 'aman0-007/wildlife-portfolio') },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
}));
