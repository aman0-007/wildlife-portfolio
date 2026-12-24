/** Finds gaps and broken references in the content. Usage: npm run check */
import { photos } from '../src/data/photos.ts';
import { categories } from '../src/data/categories.ts';
import { species } from '../src/data/species.ts';
import { stories } from '../src/data/stories.ts';
import { places } from '../src/data/locations.ts';
import { achievements } from '../src/data/achievements.ts';
import { trips } from '../src/data/trips.ts';
import { site } from '../src/data/site.ts';
import { validate } from '../src/lib/validate.ts';

const problems = validate({ site, photos, categories, species, stories, locations: places, achievements, trips });
if (problems.length) { console.error(problems.map((p) => `${p.section}, ${p.where}: ${p.message}`).join('\n')); process.exitCode = 1; }
else console.log(`${photos.length} photographs, ${species.length} species, ${stories.length} stories, ${places.length} locations: all good.`);
