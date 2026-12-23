export type Category = 'wildlife' | 'birds' | 'mammals' | 'reptiles' | 'landscapes' | 'macro';

export interface Photo {
  /** Unique, URL-safe name. Also the file name in /originals and /public/photos. */
  id: string;
  /** Where `npm run photos` downloads the original, if /originals/<id>.jpg does not exist. */
  source?: string;
  title: string;
  /** Common name of the subject, or the kind of place for a landscape. */
  subject: string;
  latin?: string;
  description: string;
  /** Used by screen readers and search engines. Say what is in the frame. */
  alt: string;
  categories: Category[];
  /** Slug from species.ts, if the photograph belongs in one of the species rooms. */
  species?: string;
  /** Id from locations.ts. */
  location: string;
  year: number;
  exif?: string;
  /** CSS object-position, used whenever the photograph is cropped. */
  focus?: string;
  /** Who made the photograph, if it is not the photographer's own. */
  credit?: { name: string; url: string };
  /** Keeps the photograph out of the gallery, the map and the lists. */
  unlisted?: boolean;
  /** Shown early in the gallery. Lower comes first. */
  rank?: number;
}

export interface Species {
  slug: string;
  name: string;
  latin: string;
  /** What a group of them is called. */
  collective: string;
  cover: string;
  /** The colours of this room. */
  ground: string;
  accent: string;
  /** Hours of the day when they are most active, as [from, to] pairs on a 24-hour clock. */
  active: [number, number][];
  activeLabel: string;
  note: string;
  essay: string;
  /** How the room hangs its photographs. */
  hang: 'frieze' | 'stack' | 'scatter';
}

export type StoryBlock =
  | { type: 'text'; body: string[]; heading?: string }
  | { type: 'full'; photo: string }
  | { type: 'pair'; photos: [string, string] }
  | { type: 'aside'; photo: string; body: string[] }
  | { type: 'quote'; body: string };

export interface Story {
  slug: string;
  title: string;
  location: string;
  date: string;
  intro: string;
  cover: string;
  /** Photographs shown beside the story on the home page. */
  photos: string[];
  /** Composition used on the home page. */
  layout: 'bleed' | 'split' | 'panorama' | 'triptych';
  blocks: StoryBlock[];
}

export interface Place {
  id: string;
  name: string;
  country: string;
  region: string;
  lat: number;
  lon: number;
  description: string;
}

export interface Achievement {
  year: number;
  kind: 'Award' | 'Publication' | 'Exhibition' | 'Featured';
  title: string;
  by: string;
  /** Photograph shown when the entry is hovered or focused. */
  photo?: string;
  url?: string;
}
