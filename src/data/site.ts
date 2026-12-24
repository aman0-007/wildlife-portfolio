import { pick } from '../lib/preview.ts';
import data from '../content/site.json' with { type: 'json' };

export const site = pick('site', data);
