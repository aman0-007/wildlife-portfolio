import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// `vite build --mode embed` makes a build that runs from any folder, with hash routes.
export default defineConfig(({ mode }) => ({
  // BASE_PATH is the folder the site is served from, such as /wildlife-portfolio on GitHub Pages
  base: mode === 'embed' ? './' : `${process.env.BASE_PATH ?? ''}/`,
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
}));
