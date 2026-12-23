/** Finds broken references between the data files. Usage: npm run check */
import { photos } from '../src/data/photos.ts';
import { species } from '../src/data/species.ts';
import { stories } from '../src/data/stories.ts';
import { places } from '../src/data/locations.ts';
import { achievements } from '../src/data/achievements.ts';
import { site } from '../src/data/site.ts';

const errors: string[] = [];
const ids = new Set(photos.map((p) => p.id));
const placeIds = new Set(places.map((p) => p.id));
const slugs = new Set(species.map((s) => s.slug));
const photo = (id: string | undefined, where: string) => { if (id && !ids.has(id)) errors.push(`${where}: no photograph "${id}"`); };
const place = (id: string, where: string) => { if (!placeIds.has(id)) errors.push(`${where}: no location "${id}"`); };

if (ids.size !== photos.length) errors.push('photos: two photographs share an id');
for (const p of photos) {
  place(p.location, `photo ${p.id}`);
  if (p.species && !slugs.has(p.species)) errors.push(`photo ${p.id}: no species "${p.species}"`);
  if (!p.categories.length && !p.unlisted) errors.push(`photo ${p.id}: no category`);
}
for (const s of species) {
  photo(s.cover, `species ${s.slug}`);
  if (!photos.some((p) => p.species === s.slug)) errors.push(`species ${s.slug}: no photographs`);
}
for (const s of stories) {
  place(s.location, `story ${s.slug}`);
  photo(s.cover, `story ${s.slug}`);
  s.photos.forEach((id) => photo(id, `story ${s.slug}`));
  for (const b of s.blocks) {
    if ('photo' in b) photo(b.photo, `story ${s.slug}`);
    if ('photos' in b) b.photos.forEach((id) => photo(id, `story ${s.slug}`));
  }
}
for (const l of places) if (!photos.some((p) => !p.unlisted && p.location === l.id)) errors.push(`location ${l.id}: no photographs`);
for (const a of achievements) photo(a.photo, `achievement "${a.title}"`);
site.hero.forEach((id) => photo(id, 'site.hero'));
photo(site.contactPhoto, 'site.contactPhoto');
photo(site.about.portrait, 'site.about.portrait');

if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`${photos.length} photographs, ${species.length} species, ${stories.length} stories, ${places.length} locations: all references resolve.`);
