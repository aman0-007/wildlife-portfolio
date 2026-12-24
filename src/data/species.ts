import { pick } from '../lib/preview.ts';
import data from '../content/species.json' with { type: 'json' };

export const species = pick('species', data);
