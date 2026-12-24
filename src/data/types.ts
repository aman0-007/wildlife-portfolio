/** The content itself is in src/content/*.json, which the control room at /admin edits. */

export interface CategoryInfo { id: string; label: string; line: string }

export interface Photo {
  /** Unique, URL-safe name. Other content points here with it. */
  id: string;
  /** File name in /originals, if it is not the id. The control room gives every upload a new one. */
  image?: string;
  /** Where `npm run photos` downloads the original, if /originals/<image or id>.jpg does not exist. */
  source?: string;
  title: string;
  /** Common name of the subject, or the kind of place for a landscape. */
  subject: string;
  latin?: string;
  description: string;
  /** Used by screen readers and search engines. Say what is in the frame. */
  alt: string;
  categories: string[];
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
  /** IUCN Red List category. Leave out where a room covers many species. */
  status?: 'LC' | 'NT' | 'VU' | 'EN' | 'CR';
  statusNote?: string;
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

export interface Trip {
  slug: string;
  title: string;
  kind: 'Workshop' | 'Trip' | 'Assignment' | 'Exhibition';
  location: string;
  /** First and last day, as 2027-02-08. A trip leaves the site by itself once it is over. */
  from: string;
  to: string;
  photo?: string;
  note: string;
  price: string;
  /** Whether visitors can ask to join. */
  access: 'open' | 'full' | 'private';
}

export interface Site {
  name: string;
  tagline: string;
  seo: { title: string; description: string };
  /** Shows who made the sample photographs, and marks sample text. */
  showSampleCredits: boolean;
  /** Photo ids that open the site, in order. */
  hero: string[];
  contactPhoto: string;
  /** The section that runs through one day. Times are on a 24-hour clock, such as 05:50. */
  day: { moments: { time: string; photo: string; line: string }[] };
  /** The room where visitors try a print. Sizes are the long side of the photograph, in centimetres. */
  prints: {
    /** Photographs offered as prints. Empty means the whole gallery. */
    photos: string[];
    note: string;
    sizes: { long: number; price: string }[];
    frames: { name: string; color: string; mount: boolean; bare: boolean }[];
    walls: { name: string; color: string }[];
  };
  /** What each month is like, January first. */
  year: { months: { photo: string; line: string; species: string[] }[] };
  headings: Record<'explore' | 'work' | 'workLine' | 'stories' | 'storiesLine' | 'wall' | 'wallLine' | 'year' | 'yearLine' | 'day' | 'philosophy' | 'favourites' | 'map' | 'recognition' | 'contact' | 'footer', string>;
  about: {
    portrait: string;
    greeting: string;
    bio: string[];
    philosophy: string[];
    favourites: { species: string; note: string }[];
    record: { value: string; label: string }[];
    places: string;
  };
  contact: {
    email: string;
    instagram: { handle: string; url: string };
    invitation: string;
    replyNote: string;
    /** Accepts the enquiry as a JSON POST. While empty, the form prepares an email instead. */
    formEndpoint: string;
  };
}

export interface Content {
  site: Site;
  photos: Photo[];
  categories: CategoryInfo[];
  species: Species[];
  stories: Story[];
  locations: Place[];
  achievements: Achievement[];
  trips: Trip[];
}
