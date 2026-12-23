# Wildlife photography portfolio

React, TypeScript, Tailwind CSS, Framer Motion and React Router, built with Vite. Needs Node 22.18 or newer.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Local site with live reload |
| `npm run build` | Type check and production build in `dist/` |
| `npm run photos` | Prepares new photographs: WebP sizes, dimensions, blur previews |
| `npm run check` | Finds broken links between photographs, species, stories and places |

## Changing the content

Everything lives in `src/data/`. No component needs editing.

| File | Holds |
| --- | --- |
| `site.ts` | Name, tagline, opening photographs, biography, contact details |
| `photos.ts` | Every photograph and its caption |
| `categories.ts`, `species.ts` | Gallery filters and species rooms |
| `stories.ts` | Expeditions, built from text, photo, pair, aside and quote blocks |
| `locations.ts` | Places on the map. Regions and countries in the filters come from here |
| `achievements.ts` | Awards, publications, exhibitions |

**Add a photograph:** put `my-tiger.jpg` in `originals/`, add an entry with `id: 'my-tiger'` to `photos.ts`, run `npm run photos`.

**Replace a sample:** put your file in `originals/` under the sample's id, update its entry (remove `source` and `credit`), run `npm run photos -- --force`.

**Remove a photograph:** delete its entry, run `npm run photos`, then `npm run check` to see where it was still used.

## Publishing

`.github/workflows/deploy.yml` checks, builds and publishes the site to GitHub Pages on every push to `main`. It needs one setting: **Settings > Pages > Build and deployment > Source: GitHub Actions**. To publish without a push, open the Actions tab, choose "Deploy to GitHub Pages" and press "Run workflow".

## Before going live

- Replace the sample name, texts, awards and photographs, then set `showSampleCredits: false` in `site.ts`.
- Set `contact.email`, `contact.instagram` and `contact.formEndpoint` in `site.ts`. The endpoint is any URL that accepts a JSON POST, such as a Formspree form. While it is empty, the form prepares an email for the visitor to send.
- Update the title and description in `index.html` too.
- On a host other than GitHub Pages, serve `index.html` for unknown paths, because the site uses real URLs (`/stories/...`).

Sample photographs are from Unsplash, under the Unsplash License. Behind a proxy, run `npm run photos` with `NODE_USE_ENV_PROXY=1`.
