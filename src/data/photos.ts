import { pick } from '../lib/preview.ts';
import data from '../content/photos.json' with { type: 'json' };

export const photos = pick('photos', data);
