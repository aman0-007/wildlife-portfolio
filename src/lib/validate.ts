import type { Content } from '../data/types';
import { isDate, MONTHS } from './dates.ts';

export interface Problem { where: string; message: string; /** Control room section and entry to open */ section: keyof Content; index?: number }

/** Everything that would break the site or leave a hole in it. Used before publishing and before every build. */
export function validate(c: Content): Problem[] {
  const out: Problem[] = [];
  const photoIds = new Set(c.photos.map((p) => p.id));
  const placeIds = new Set(c.locations.map((p) => p.id));
  const slugs = new Set(c.species.map((s) => s.slug));
  const cats = new Set(c.categories.map((k) => k.id));
  const section = (name: keyof Content, index: number | undefined, where: string) => {
    const add = (message: string) => out.push({ section: name, index, where, message });
    return {
      add,
      need: (v: unknown, label: string) => { if (typeof v === 'string' ? !v.trim() : v == null) add(`${label} is empty.`); },
      photo: (id: string | undefined, label: string, required = true) => {
        if (!id) { if (required) add(`${label}: choose a photograph.`); } else if (!photoIds.has(id)) add(`${label}: the photograph “${id}” no longer exists.`);
      },
      place: (id: string) => { if (!placeIds.has(id)) add(id ? `The location “${id}” no longer exists.` : 'Choose a location.'); },
    };
  };
  const unique = (name: keyof Content, ids: string[], what: string) => {
    ids.forEach((id, i) => { if (ids.indexOf(id) !== i) section(name, i, id).add(`Two ${what} share the name “${id}”.`); });
  };
  unique('photos', c.photos.map((p) => p.id), 'photographs');
  unique('species', c.species.map((p) => p.slug), 'species');
  unique('stories', c.stories.map((p) => p.slug), 'stories');
  unique('locations', c.locations.map((p) => p.id), 'locations');
  unique('categories', c.categories.map((p) => p.id), 'categories');

  c.photos.forEach((p, i) => {
    const s = section('photos', i, p.title || p.id);
    s.need(p.title, 'Title'); s.need(p.subject, 'Subject'); s.need(p.alt, 'What is in the picture');
    s.place(p.location);
    if (!p.image && !p.source) s.add('Choose an image file.');
    if (p.species && !slugs.has(p.species)) s.add(`The species room “${p.species}” no longer exists.`);
    for (const k of p.categories) if (!cats.has(k)) s.add(`The category “${k}” no longer exists.`);
    if (!p.categories.length && !p.unlisted) s.add('Choose at least one category, or hide it from the gallery.');
    if (!Number.isInteger(p.year)) s.add('Year must be a number.');
  });
  c.categories.forEach((k, i) => section('categories', i, k.label || k.id).need(k.label, 'Name'));
  c.species.forEach((x, i) => {
    const s = section('species', i, x.name || x.slug);
    s.need(x.name, 'Name'); s.photo(x.cover, 'Cover');
    for (const v of [x.ground, x.accent]) if (!/^#[0-9a-f]{6}$/i.test(v)) s.add('Colours must look like #1b2a20.');
  });
  c.stories.forEach((x, i) => {
    const s = section('stories', i, x.title || x.slug);
    s.need(x.title, 'Title'); s.need(x.intro, 'Introduction'); s.place(x.location); s.photo(x.cover, 'Cover');
    x.photos.forEach((id) => s.photo(id, 'Photographs from the trip'));
    x.blocks.forEach((b, n) => {
      if ('photo' in b) s.photo(b.photo, `Part ${n + 1}`);
      if ('photos' in b) { b.photos.forEach((id) => s.photo(id, `Part ${n + 1}`)); if (b.photos.length !== 2) s.add(`Part ${n + 1}: choose two photographs.`); }
    });
  });
  c.locations.forEach((x, i) => {
    const s = section('locations', i, x.name || x.id);
    s.need(x.name, 'Name'); s.need(x.country, 'Country'); s.need(x.region, 'Region');
    if (!(Math.abs(x.lat) <= 90 && Math.abs(x.lon) <= 180)) s.add('Latitude must be within 90 and longitude within 180.');
  });
  c.achievements.forEach((x, i) => { const s = section('achievements', i, x.title || String(x.year)); s.need(x.title, 'Title'); s.photo(x.photo, 'Photograph', false); if (!Number.isInteger(x.year)) s.add('Year must be a number.'); });
  unique('trips', c.trips.map((t) => t.slug), 'trips');
  c.trips.forEach((x, i) => {
    const s = section('trips', i, x.title || x.slug);
    s.need(x.title, 'Title'); s.place(x.location); s.photo(x.photo, 'Photograph', false);
    if (!isDate(x.from) || !isDate(x.to)) s.add('Choose the first and the last day.');
    else if (x.to < x.from) s.add('The last day is before the first day.');
  });
  const s = section('site', undefined, 'Site and texts');
  s.need(c.site.name, 'Photographer’s name'); s.need(c.site.contact.email, 'Email');
  if (!c.site.hero.length) s.add('Choose at least one opening photograph.');
  c.site.hero.forEach((id) => s.photo(id, 'Opening photographs'));
  s.photo(c.site.contactPhoto, 'Contact background'); s.photo(c.site.about.portrait, 'Portrait');
  if (c.site.contact.formEndpoint && !/^https:\/\//.test(c.site.contact.formEndpoint)) s.add('The form address must start with https://');
  c.site.day?.moments.forEach((m, i) => { s.photo(m.photo, `One day, moment ${i + 1}`); if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(m.time)) s.add(`One day, moment ${i + 1}: write the time like 05:50.`); });
  c.site.year.months.forEach((m, i) => { s.photo(m.photo, `The year ahead, ${MONTHS[i]}`, false); m.species.forEach((x) => { if (!slugs.has(x)) s.add(`The year ahead, ${MONTHS[i]}: a species room no longer exists.`); }); });
  c.site.prints.photos.forEach((id) => s.photo(id, 'On your wall'));
  c.site.prints.sizes.forEach((x) => { if (!(x.long >= 10 && x.long <= 400)) s.add('On your wall: sizes must be between 10 and 400 cm.'); });
  for (const x of [...c.site.prints.frames, ...c.site.prints.walls]) { if (!/^#[0-9a-f]{6}$/i.test(x.color)) s.add(`On your wall, ${x.name || 'a colour'}: colours must look like #1b2a20.`); if (!x.name.trim()) s.add('On your wall: a frame or wall has no name.'); }
  c.site.about.favourites.forEach((f) => { if (!slugs.has(f.species)) s.add('Favourite animals: a species room no longer exists.'); });
  return out;
}

/** Titles of the entries that use an id, so nothing in use is deleted by accident. */
export function usedBy(c: Content, kind: 'photo' | 'species' | 'location' | 'category', id: string): string[] {
  const out: string[] = [];
  if (kind === 'photo') {
    const { site } = c;
    if (site.hero.includes(id)) out.push('the opening photographs');
    if (site.contactPhoto === id) out.push('the contact background');
    if (site.about.portrait === id) out.push('the portrait');
    if (site.day?.moments.some((m) => m.photo === id)) out.push('the section about one day');
    if (site.prints.photos.includes(id)) out.push('the prints on offer');
    site.year.months.forEach((m, i) => { if (m.photo === id) out.push(`${MONTHS[i]} in the year ahead`); });
    c.trips.forEach((t) => { if (t.photo === id) out.push(`the trip “${t.title}”`); });
    c.species.forEach((s) => { if (s.cover === id) out.push(`the ${s.name} room`); });
    c.stories.forEach((s) => { if (s.cover === id || s.photos.includes(id) || s.blocks.some((b) => ('photo' in b && b.photo === id) || ('photos' in b && b.photos.includes(id)))) out.push(`the story “${s.title}”`); });
    c.achievements.forEach((a) => { if (a.photo === id) out.push(`the achievement “${a.title}”`); });
  } else {
    const n = c.photos.filter((p) => (kind === 'species' ? p.species === id : kind === 'location' ? p.location === id : p.categories.includes(id))).length;
    if (n) out.push(`${n} photograph${n > 1 ? 's' : ''}`);
    if (kind === 'location') c.trips.forEach((t) => { if (t.location === id) out.push(`the trip “${t.title}”`); });
    if (kind === 'species') c.site.year.months.forEach((m, i) => { if (m.species.includes(id)) out.push(`${MONTHS[i]} in the year ahead`); });
    if (kind === 'location') c.stories.forEach((s) => { if (s.location === id) out.push(`the story “${s.title}”`); });
    if (kind === 'species' && c.site.about.favourites.some((f) => f.species === id)) out.push('the favourite animals');
  }
  return out;
}
