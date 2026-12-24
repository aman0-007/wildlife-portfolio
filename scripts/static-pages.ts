/**
 * GitHub Pages only serves files that exist. This gives every story and species its own
 * HTML file, and a 404.html for everything else, so direct links and reloads work.
 * Usage, after a build: npm run pages
 */
import { copyFile, mkdir } from 'node:fs/promises';
import { species } from '../src/data/species.ts';
import { stories } from '../src/data/stories.ts';

const DIST = new URL('../dist/', import.meta.url);
const pages = ['404', 'admin', ...stories.map((s) => `stories/${s.slug}`), ...species.map((s) => `species/${s.slug}`)];

await Promise.all(['stories', 'species'].map((dir) => mkdir(new URL(dir, DIST), { recursive: true })));
await Promise.all(pages.map((page) => copyFile(new URL('index.html', DIST), new URL(`${page}.html`, DIST))));
console.log(`${pages.length} pages written.`);
