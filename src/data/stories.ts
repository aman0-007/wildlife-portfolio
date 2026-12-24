import { pick } from '../lib/preview.ts';
import data from '../content/stories.json' with { type: 'json' };

export const stories = pick('stories', data);
