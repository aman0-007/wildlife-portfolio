import type { Content } from '@/data/types';

type Options = (c: Content) => { value: string; label: string }[];
/** One editable value. The forms are drawn from these lists, so a new field only needs a line here. */
export type Field = { key: string; label: string; help?: string } & (
  | { type: 'text' | 'area' | 'number' | 'toggle' | 'color' | 'photo' | 'photos' | 'hours' | 'blocks' }
  | { type: 'optionalText' | 'optionalPhoto' }
  | { type: 'paragraphs' }
  | { type: 'select'; options: Options; none?: string; /** Offers to make a new entry */ adds?: 'locations' | 'species' }
  | { type: 'checks'; options: Options }
  | { type: 'list'; fields: Field[]; blank: (c: Content) => object; item: string }
  | { type: 'group'; fields: Field[] }
);

export const speciesOptions: Options = (c) => c.species.map((s) => ({ value: s.slug, label: s.name }));
export const placeOptions: Options = (c) => c.locations.map((l) => ({ value: l.id, label: `${l.name}, ${l.country}` }));
export const categoryOptions: Options = (c) => c.categories.map((k) => ({ value: k.id, label: k.label }));
const fixed = (...o: [string, string][]): Options => () => o.map(([value, label]) => ({ value, label }));

export const photoFields: Field[] = [
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'subject', label: 'Subject', type: 'text', help: 'The animal or kind of place, such as “Bengal tiger” or “Pine forest”.' },
  { key: 'description', label: 'Description', type: 'area', help: 'Shown under the photograph when it is opened.' },
  { key: 'location', label: 'Location', type: 'select', options: placeOptions, adds: 'locations' },
  { key: 'categories', label: 'Categories', type: 'checks', options: categoryOptions },
  { key: 'species', label: 'Species room', type: 'select', options: speciesOptions, none: 'None', adds: 'species' },
  { key: 'year', label: 'Year', type: 'number' },
];
/** Folded away until somebody wants them. */
export const photoMore: Field[] = [
  { key: 'alt', label: 'What is in the picture', type: 'area', help: 'Read aloud to visitors who cannot see it, and used by search engines. If you leave it empty, the subject and place are used.' },
  { key: 'latin', label: 'Scientific name', type: 'optionalText' },
  { key: 'exif', label: 'Camera settings', type: 'optionalText', help: 'Optional, such as “400 mm, f/5.6, 1/1000 s”.' },
  { key: 'unlisted', label: 'Hide from the gallery, species rooms and map', type: 'toggle' },
];

export const siteGroups: { title: string; about: string; fields: Field[] }[] = [
  { title: 'Opening', about: 'Name, tagline and full-screen photographs', fields: [
    { key: 'name', label: 'Name', type: 'text' }, { key: 'tagline', label: 'Tagline', type: 'text' },
    { key: 'hero', label: 'Opening photographs', type: 'photos', help: 'Shown full screen, one after another. Wide photographs work best.' },
    { key: 'headings', label: '', type: 'group', fields: [{ key: 'explore', label: 'Button', type: 'text' }] },
  ] },
  { title: 'Gallery', about: 'Heading and line', fields: [{ key: 'headings', label: '', type: 'group', fields: [{ key: 'work', label: 'Heading', type: 'text' }, { key: 'workLine', label: 'Line', type: 'text' }] }] },
  { title: 'Stories', about: 'Heading and line above the stories', fields: [{ key: 'headings', label: '', type: 'group', fields: [{ key: 'stories', label: 'Heading', type: 'text' }, { key: 'storiesLine', label: 'Line', type: 'text' }] }] },
  { title: 'One day', about: 'Photographs from morning to night', fields: [
    { key: 'headings', label: '', type: 'group', fields: [{ key: 'day', label: 'Heading', type: 'text' }] },
    { key: 'day', label: '', type: 'group', fields: [
      { key: 'moments', label: 'Moments', help: 'They play in order of time. With fewer than two, the website leaves this section out.', type: 'list', item: 'moment', blank: () => ({ time: '12:00', photo: '', line: '' }), fields: [
        { key: 'photo', label: 'Photograph', type: 'photo' }, { key: 'time', label: 'Time, such as 05:50', type: 'text' }, { key: 'line', label: 'Line', type: 'area' }] },
    ] },
  ] },
  { title: 'About', about: 'Portrait, biography and philosophy', fields: [
    { key: 'about', label: '', type: 'group', fields: [
    { key: 'portrait', label: 'Portrait', type: 'photo' },
    { key: 'greeting', label: 'Opening line', type: 'text' },
    { key: 'bio', label: 'Biography', type: 'paragraphs' },
    { key: 'philosophy', label: 'Philosophy', type: 'paragraphs' },
    { key: 'favourites', label: 'Favourite animals', type: 'list', item: 'animal', blank: (c) => ({ species: c.species[0]?.slug ?? '', note: '' }), fields: [
      { key: 'species', label: 'Animal', type: 'select', options: speciesOptions }, { key: 'note', label: 'Why', type: 'text' }] },
    { key: 'record', label: 'Figures', type: 'list', item: 'figure', blank: () => ({ value: '', label: '' }), fields: [
      { key: 'value', label: 'Number', type: 'text' }, { key: 'label', label: 'What it counts', type: 'text' }] },
    { key: 'places', label: 'Line about places', type: 'area' },
  ] },
    { key: 'headings', label: '', type: 'group', fields: [{ key: 'philosophy', label: 'Heading above the philosophy', type: 'text' }, { key: 'favourites', label: 'Heading above the animals', type: 'text' }] },
  ] },
  { title: 'Map', about: 'Heading', fields: [{ key: 'headings', label: '', type: 'group', fields: [{ key: 'map', label: 'Heading', type: 'text' }] }] },
  { title: 'Recognition', about: 'Heading', fields: [{ key: 'headings', label: '', type: 'group', fields: [{ key: 'recognition', label: 'Heading', type: 'text' }] }] },
  { title: 'Contact', about: 'Email, Instagram and the form', fields: [
    { key: 'headings', label: '', type: 'group', fields: [{ key: 'contact', label: 'Heading', type: 'text' }] },
    { key: 'contactPhoto', label: 'Background photograph', type: 'photo' },
    { key: 'contact', label: '', type: 'group', fields: [
      { key: 'invitation', label: 'Invitation', type: 'area' }, { key: 'email', label: 'Email', type: 'text' },
      { key: 'instagram', label: '', type: 'group', fields: [{ key: 'handle', label: 'Instagram name', type: 'text' }, { key: 'url', label: 'Instagram link', type: 'text' }] },
      { key: 'formEndpoint', label: 'Form address', type: 'text', help: 'From a form service such as Formspree. While empty, the form prepares an email for the visitor to send.' },
      { key: 'replyNote', label: 'Message after sending', type: 'area' },
    ] },
  ] },
  { title: 'Search engines and notices', about: 'Page title, sample notices and footer', fields: [
    { key: 'seo', label: '', type: 'group', fields: [{ key: 'title', label: 'Page title', type: 'text' }, { key: 'description', label: 'Description in search results', type: 'area' }] },
    { key: 'showSampleCredits', label: 'Show the sample notices and photo credits', type: 'toggle', help: 'Turn off once every photograph and text is your own.' },
    { key: 'headings', label: '', type: 'group', fields: [{ key: 'footer', label: 'Footer line, once the sample notices are off', type: 'text' }] },
  ] },
];

/** Every field as a path, such as about.bio, to find the form that holds it. */
export const paths = (fields: Field[], prefix = ''): string[] => fields.flatMap((f) => (f.type === 'group' ? [prefix + f.key, ...paths(f.fields, `${prefix}${f.key}.`)] : [prefix + f.key]));
export const groupOf = (path: string) => Math.max(0, siteGroups.findIndex((g) => {
  const all = paths(g.fields);
  return all.includes(path) && !(path === 'headings' || path === 'day' && !all.includes('day.moments'));
}));

/** The sections that are plain lists of entries. */
export const lists = {
  stories: { title: 'Stories', item: 'story', id: 'slug', name: 'title', photo: 'cover', fields: [
    { key: 'title', label: 'Title', type: 'text' }, { key: 'location', label: 'Location', type: 'select', options: placeOptions },
    { key: 'date', label: 'Date', type: 'text', help: 'As it should read, such as “October 2025”.' }, { key: 'intro', label: 'Introduction', type: 'area' },
    { key: 'cover', label: 'Cover', type: 'photo' }, { key: 'photos', label: 'Photographs from the trip', type: 'photos' },
    { key: 'layout', label: 'Layout on the home page', type: 'select', options: fixed(['bleed', 'Full-width cover'], ['split', 'Tall cover, text beside it'], ['panorama', 'Wide panorama'], ['triptych', 'Three photographs together']) },
    { key: 'blocks', label: 'The story', type: 'blocks' },
  ], blank: (c: Content) => ({ slug: '', title: '', location: c.locations[0]?.id ?? '', date: '', intro: '', cover: '', photos: [], layout: 'split', blocks: [{ type: 'text', body: [''] }] }) },
  species: { title: 'Species rooms', item: 'species', id: 'slug', name: 'name', photo: 'cover', fields: [
    { key: 'name', label: 'Name', type: 'text' }, { key: 'latin', label: 'Scientific name', type: 'text' }, { key: 'collective', label: 'A group is called', type: 'text' },
    { key: 'cover', label: 'Cover', type: 'photo' }, { key: 'note', label: 'Short note, on the home page', type: 'area' }, { key: 'essay', label: 'Text in the room', type: 'area' },
    { key: 'status', label: 'IUCN Red List', type: 'select', none: 'Do not show', options: fixed(['LC', 'Least concern'], ['NT', 'Near threatened'], ['VU', 'Vulnerable'], ['EN', 'Endangered'], ['CR', 'Critically endangered']), help: 'Look it up on iucnredlist.org.' }, { key: 'statusNote', label: 'How they are doing', type: 'optionalText' },
    { key: 'ground', label: 'Background colour', type: 'color', help: 'Keep it dark, so that the text stays readable.' }, { key: 'accent', label: 'Highlight colour', type: 'color' },
    { key: 'activeLabel', label: 'Most active, in words', type: 'text' }, { key: 'active', label: 'Most active, in hours', type: 'hours' },
    { key: 'hang', label: 'How photographs hang', type: 'select', options: fixed(['frieze', 'One long row'], ['stack', 'One at a time, large'], ['scatter', 'Loosely grouped']) },
  ], blank: () => ({ slug: '', name: '', latin: '', collective: '', cover: '', ground: '#1b2a20', accent: '#c6a870', active: [[6, 10]], activeLabel: '', note: '', essay: '', hang: 'scatter' }) },
  locations: { title: 'Places', item: 'location', id: 'id', name: 'name', photo: '', fields: [
    { key: 'name', label: 'Name', type: 'text' }, { key: 'country', label: 'Country', type: 'text' }, { key: 'region', label: 'Region', type: 'text', help: 'A filter on the map. Reuse an existing one, such as Asia or Africa, to group places.' },
    { key: 'lat', label: 'Latitude', type: 'number', help: 'In Google Maps, right-click the place to copy both numbers. South is negative.' }, { key: 'lon', label: 'Longitude', type: 'number', help: 'West is negative.' },
    { key: 'description', label: 'Description', type: 'area' },
  ], blank: () => ({ id: '', name: '', country: '', region: '', lat: 0, lon: 0, description: '' }) },
  achievements: { title: 'Achievements', item: 'achievement', id: '', name: 'title', photo: 'photo', fields: [
    { key: 'title', label: 'Title', type: 'text' }, { key: 'kind', label: 'Kind', type: 'select', options: fixed(['Award', 'Award'], ['Publication', 'Publication'], ['Exhibition', 'Exhibition'], ['Featured', 'Featured']) },
    { key: 'by', label: 'Organisation', type: 'text' }, { key: 'year', label: 'Year', type: 'number' }, { key: 'photo', label: 'Photograph', type: 'optionalPhoto' }, { key: 'url', label: 'Link', type: 'optionalText' },
  ], blank: () => ({ year: new Date().getFullYear(), kind: 'Award', title: '', by: '' }) },
  categories: { title: 'Categories', item: 'category', id: 'id', name: 'label', photo: '', fields: [
    { key: 'label', label: 'Name', type: 'text' }, { key: 'line', label: 'Line shown when chosen', type: 'text' },
  ], blank: () => ({ id: '', label: '', line: '' }) },
} satisfies Record<string, { title: string; item: string; id: string; name: string; photo: string; fields: Field[]; blank: (c: Content) => object }>;
export type ListName = keyof typeof lists;
