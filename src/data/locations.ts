import { pick } from '../lib/preview.ts';
import data from '../content/locations.json' with { type: 'json' };

export const places = pick('locations', data);
