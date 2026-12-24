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

## The control room

Open `/admin` on the published site. It shows the website itself: click any photograph or text to change it, and the page follows as you type. The other tabs list everything for bigger jobs, such as uploading many photographs and setting their place or category together. Every step can be undone.

**Publish** lists what changed, saves one commit to `main`, and the workflow below rebuilds the site. **History** brings back any earlier version.

**Prints** holds the sizes, prices, frames and wall colours for "On your wall". **Calendar** holds trips and workshops with their dates. A trip leaves the site by itself the day after it ends.

**Giving somebody access.** They need an access key, not a GitHub account. The repository owner makes it:

1. Open [new fine-grained token](https://github.com/settings/personal-access-tokens/new).
2. Name it after the person and choose when it expires.
3. Repository access: **Only select repositories**, and choose this one only.
4. Permissions: **Contents, Read and write**. Nothing else.
5. Generate it and hand it over privately, like a password. Never put it in this repository.

The key can change every file in this repository, so make one per person. To end somebody's access, delete their key on GitHub. Commits made with it appear under the owner's name.

Uploads are reduced to 2600 px and lose hidden data such as GPS positions. If this repository is public, so are its uploads and its history, including photographs that were later replaced.

## Links to one photograph

Every photograph has its own address, `/photo/<id>`, with its own title and picture when it is shared. `npm run pages` writes these after a build, along with a sitemap, using `SITE_URL` as the public address.

In components, `edit(section, key)` from `src/lib/preview.ts` marks what a click changes in the control room. Add it to anything new that comes from the content.

## Changing the content by hand

Everything lives in `src/content/`, one JSON file per section. The shapes are described in `src/data/types.ts`, and the forms in the control room are drawn from `src/admin/schema.ts`. The order of `photos.json` is the order of the gallery.

**Add a photograph:** put `my-tiger.jpg` in `originals/`, add an entry with `"id": "my-tiger"` to `photos.json`, run `npm run photos`.

**Replace one:** put the new file in `originals/` under a new name, set the entry's `image` to that name without `.jpg`, remove `source` and `credit`, run `npm run photos`.

**Remove one:** delete its entry, then run `npm run check` to see where it was still used.

## Publishing

`.github/workflows/deploy.yml` checks, builds and publishes the site to GitHub Pages on every push to `main`. It needs one setting: **Settings > Pages > Build and deployment > Source: GitHub Actions**. To publish without a push, open the Actions tab, choose "Deploy to GitHub Pages" and press "Run workflow".

## Before going live

- Replace the sample name, texts, awards and photographs, then turn off the sample notices under Site and texts.
- Set the email, Instagram and form address under Contact. The form address is any URL that accepts a JSON POST, such as a Formspree form. While it is empty, the form prepares an email for the visitor to send.
- Update the page title and description under Search engines and notices.
- On a host other than GitHub Pages, serve `index.html` for unknown paths, because the site uses real URLs (`/stories/...`).

Sample photographs are from Unsplash, under the Unsplash License. Behind a proxy, run `npm run photos` with `NODE_USE_ENV_PROXY=1`.
