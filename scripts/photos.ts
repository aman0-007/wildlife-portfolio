/**
 * Prepares every photograph listed in src/data/photos.ts:
 *   1. takes originals/<image or id>.jpg|png|webp|tif, or downloads `source` if there is none
 *   2. writes responsive WebP files to public/photos/
 *   3. records size, average colour and a tiny blur in src/data/generated-photo-meta.json
 *
 * Usage: npm run photos            only new photographs
 *        npm run photos -- --force  everything again
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { photos } from '../src/data/photos.ts';

const WIDTHS = [560, 1200, 2200];
const META = new URL('../src/data/generated-photo-meta.json', import.meta.url);
const OUT = new URL('../public/photos/', import.meta.url);
const ORIGINALS = new URL('../originals/', import.meta.url);
const force = process.argv.includes('--force');

type Meta = Record<string, { w: number; h: number; color: string; blur: string; widths: number[] }>;
const old: Meta = JSON.parse(await readFile(META, 'utf8'));
const meta: Meta = {};
await mkdir(OUT, { recursive: true });
await mkdir(ORIGINALS, { recursive: true });
const local = await readdir(ORIGINALS);
const failed: string[] = [];

async function load(id: string, source?: string): Promise<Buffer> {
  const file = local.find((f) => f.replace(/\.[^.]+$/, '') === id);
  if (file) return readFile(new URL(file, ORIGINALS));
  if (!source) throw new Error(`no file originals/${id}.jpg and no source`);
  const url = source.includes('images.unsplash.com') ? `${source}?w=2600&q=85&fm=jpg` : source;
  const res = await fetch(url, { signal: AbortSignal.timeout(45_000) });
  if (!res.ok) throw new Error(`download answered ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function prepare(photo: { id: string; image?: string; source?: string }) {
  const id = photo.image ?? photo.id;
  const { source } = photo;
  if (!force && old[id] && old[id].widths.every((w) => existsSync(new URL(`${id}-${w}.webp`, OUT)))) {
    meta[id] = old[id];
    return;
  }
  try {
    const image = sharp(await sharp(await load(id, source)).rotate().toBuffer());
    const { width, height } = await image.metadata();
    const widths = WIDTHS.filter((w) => w <= width);
    if (!widths.length) widths.push(width);
    for (const w of widths)
      await image.clone().resize(w).webp({ quality: w > 1600 ? 68 : 76, effort: 4 }).toFile(new URL(`${id}-${w}.webp`, OUT).pathname);
    const blur = await image.clone().resize(20).webp({ quality: 30 }).toBuffer();
    const [r, g, b] = await image.clone().resize(1, 1).removeAlpha().raw().toBuffer();
    meta[id] = {
      w: width, h: height, widths,
      color: `rgb(${r} ${g} ${b})`,
      blur: `data:image/webp;base64,${blur.toString('base64')}`,
    };
    console.log(`  ${id}  ${width}x${height}`);
  } catch (e) {
    failed.push(`${id}: ${(e as Error).message}`);
  }
}

const queue = [...photos];
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await prepare(queue.shift()!); }));

// Files of photographs that are no longer listed
for (const f of await readdir(OUT)) if (!meta[f.replace(/-\d+\.webp$/, '')]) await rm(new URL(f, OUT));

const sorted = Object.fromEntries(Object.entries(meta).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(META, JSON.stringify(sorted, null, 1) + '\n');
console.log(`${Object.keys(meta).length} of ${photos.length} photographs ready.`);
if (failed.length) {
  console.error('Not prepared:\n  ' + failed.join('\n  '));
  process.exitCode = 1;
}
