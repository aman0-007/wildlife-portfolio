import { pick } from '../lib/preview.ts';
import data from '../content/achievements.json' with { type: 'json' };

export const achievements = pick('achievements', data);
