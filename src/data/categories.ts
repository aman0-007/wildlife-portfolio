import { pick } from '../lib/preview.ts';
import data from '../content/categories.json' with { type: 'json' };

export const categories = pick('categories', data);
