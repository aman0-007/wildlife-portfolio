import { pick } from '../lib/preview.ts';
import data from '../content/trips.json' with { type: 'json' };

export const trips = pick('trips', data);
