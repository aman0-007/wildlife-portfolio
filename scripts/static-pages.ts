/**
 * GitHub Pages only serves files that exist. This gives every story, species and photograph its own
 * HTML file, with its own title and picture for link previews, and a 404.html for everything else.
 * Usage, after a build: npm run pages   (SITE_URL is the public address, for previews and the sitemap)
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { photos } from '../src/data/photos.ts';
import { site } from '../src/data/site.ts';
import { species } from '../src/data/species.ts';
import { stories } from '../src/data/stories.ts';

const DIST = new URL('../dist/', import.meta.url);
const base = (process.env.SITE_URL ?? '').replace(/\/$/, '');
const html = await readFile(new URL('index.html', DIST), 'utf8');
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

interface Page { path: string; title: string; description: string; photo?: string; index?: boolean }
const by = `by ${site.name}`;
const pages: Page[] = [
  { path: '', ...site.seo, photo: site.hero[0], index: true },
  { path: '404', title: site.seo.title, description: '' },
  { path: 'admin', title: 'Control room', description: '' },
  ...stories.map((s) => ({ path: `stories/${s.slug}`, title: `${s.title}, a story ${by}`, description: s.intro, photo: s.cover, index: true })),
  ...species.map((s) => ({ path: `species/${s.slug}`, title: `${s.name}, photographed ${by}`, description: s.note, photo: s.cover, index: true })),
  ...photos.filter((p) => !p.unlisted).map((p) => ({ path: `photo/${p.id}`, title: `${p.title}, ${by}`, description: p.description || p.alt, photo: p.id, index: true })),
];

const files = new Map(photos.map((p) => [p.id, p]));
const cards = new Set<string>();
/** A 1200 x 630 picture, the shape that link previews use. */
async function card(id?: string) {
  const p = id ? files.get(id) : undefined;
  const key = p && (p.image ?? p.id);
  const from = key && [1200, 2200, 560].map((w) => new URL(`photos/${key}-${w}.webp`, DIST)).find((f) => existsSync(f));
  if (!key || !from) return '';
  if (!cards.has(key)) {
    cards.add(key);
    const image = sharp(from.pathname);
    const { width = 1200, height = 630 } = await image.metadata();
    const k = Math.max(1200 / width, 630 / height), w = Math.ceil(width * k), h = Math.ceil(height * k);
    const [x, y] = (p.focus ?? '50% 50%').split(' ').map((v) => parseFloat(v) / 100);
    await image.resize(w, h).extract({ left: Math.round((w - 1200) * x), top: Math.round((h - 630) * y), width: 1200, height: 630 }).jpeg({ quality: 78 }).toFile(new URL(`cards/${key}.jpg`, DIST).pathname);
  }
  return `${base}/cards/${key}.jpg`;
}

await Promise.all(['stories', 'species', 'photo', 'cards'].map((dir) => mkdir(new URL(dir, DIST), { recursive: true })));
const queue = [...pages];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let p = queue.shift(); p; p = queue.shift()) {
    const { title, description, path } = p, image = await card(p.photo);
    const head = [image && `<meta property="og:image" content="${escape(image)}" />`, base && p.index && `<meta property="og:url" content="${base}/${path}" /><link rel="canonical" href="${base}/${path}" />`].filter(Boolean).join('');
    const out = html
      .replace(/<title>.*?<\/title>/s, () => `<title>${escape(title)}</title>`)
      .replace(/(name="description" content=")[^"]*/, (_, a) => a + escape(description))
      .replace(/(og:title" content=")[^"]*/, (_, a) => a + escape(title))
      .replace(/(og:description" content=")[^"]*/, (_, a) => a + escape(description))
      .replace('</head>', () => `${head}</head>`);
    await writeFile(new URL(`${path || 'index'}.html`, DIST), out);
  }
}));
if (base) await writeFile(new URL('sitemap.xml', DIST), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => p.index).map((p) => `<url><loc>${base}/${p.path}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`${pages.length} pages written.`);
