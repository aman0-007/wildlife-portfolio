import type { Content } from '@/data/types';

declare const __REPOSITORY__: string;
export const REPO = __REPOSITORY__;
const BRANCH = 'main';
const DIR = 'src/content';
export const FILES = ['site', 'photos', 'categories', 'species', 'stories', 'locations', 'achievements', 'trips'] as const satisfies (keyof Content)[];

/** Adds the sections that the website has gained since this content was saved. */
export function complete(c: Content, now?: Content): Content {
  c.site.offer ??= now?.site.offer ?? '';
  c.trips ??= now?.trips ?? [];
  c.site.day ??= now?.site.day ?? { moments: [] };
  c.site.prints ??= now?.site.prints ?? { photos: [], note: '', sizes: [], frames: [], walls: [] };
  c.site.year ??= now?.site.year ?? { months: [] };
  for (const key of ['day', 'wall', 'wallLine', 'year', 'yearLine'] as const) c.site.headings[key] ??= now?.site.headings[key] ?? '';
  return c;
}

export class GitHubError extends Error { constructor(public status: number, message: string) { super(message); } }
export class Conflict extends Error {}

export interface Snapshot { content: Content; shas: Record<string, string> }
export interface Version { sha: string; message: string; date: string }

export function github(token: string) {
  async function call<T>(path: string, init: RequestInit & { raw?: boolean } = {}): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
        ...init, cache: 'no-store',
        headers: { Authorization: `Bearer ${token}`, Accept: init.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      });
    } catch { throw new GitHubError(0, 'GitHub could not be reached. Check your internet connection and try again.'); }
    if (!res.ok) {
      const said = await res.json().then((j) => j.message as string, () => '');
      throw new GitHubError(res.status,
        res.status === 401 ? 'This access key is not valid, or it has expired.'
          : res.status === 403 && /rate limit/i.test(said) ? 'GitHub is asking for a pause. Try again in a few minutes.'
          : res.status === 403 || res.status === 404 ? 'This access key cannot change this website.'
          : `GitHub answered ${res.status}. ${said}`);
    }
    return init.raw ? ((await res.text()) as T) : res.json();
  }
  const post = <T,>(path: string, body: unknown, method = 'POST') => call<T>(path, { method, body: JSON.stringify(body) });
  const list = (ref: string) => call<{ name: string; sha: string }[]>(`contents/${DIR}?ref=${ref}`);
  const head = () => call<{ object: { sha: string } }>(`git/ref/heads/${BRANCH}`).then((r) => r.object.sha);

  return {
    /** Fails unless the key may write. Leaves nothing behind in the repository. */
    checkAccess: () => post('git/blobs', { content: 'access check', encoding: 'utf-8' }),

    /** `now` fills in the sections that did not exist yet in an older version. */
    async load(ref?: string, now?: Content): Promise<Snapshot> {
      const files = await list(ref ?? (await head()));
      const shas: Record<string, string> = {};
      const parts = await Promise.all(FILES.map(async (name) => {
        const file = files.find((f) => f.name === `${name}.json`);
        if (!file && name === 'trips') return [name, undefined];
        if (!file) throw new Error(`The file ${name}.json is missing from the website.`);
        shas[name] = file.sha;
        return [name, JSON.parse(await call<string>(`git/blobs/${file.sha}`, { raw: true }))];
      }));
      const content = complete(Object.fromEntries(parts), now);
      return { content, shas };
    },

    history: () => call<{ sha: string; commit: { message: string; author: { date: string } } }[]>(`commits?path=${DIR}&sha=${BRANCH}&per_page=30`)
      .then((all): Version[] => all.map((c) => ({ sha: c.sha, message: c.commit.message.split('\n')[0], date: c.commit.author.date }))),

    /** Saves changed content and new photographs as one commit. */
    async publish(before: Snapshot, content: Content, images: Map<string, Blob>, message: string, force: boolean, onStep: (s: string) => void) {
      const changed = FILES.filter((n) => JSON.stringify(content[n]) !== JSON.stringify(before.content[n]));
      const tree: { path: string; mode: '100644'; type: 'blob'; sha?: string; content?: string }[] = [];
      let n = 0;
      for (const [name, blob] of images) {
        onStep(`Uploading photograph ${++n} of ${images.size}`);
        const { sha } = await post<{ sha: string }>('git/blobs', { content: await base64(blob), encoding: 'base64' });
        tree.push({ path: `originals/${name}.jpg`, mode: '100644', type: 'blob', sha });
      }
      onStep('Saving');
      for (const name of changed) tree.push({ path: `${DIR}/${name}.json`, mode: '100644', type: 'blob', content: JSON.stringify(content[name], null, 2) + '\n' });
      for (let attempt = 0; ; attempt++) {
        const parent = await head();
        if (!force) {
          const now = await list(parent);
          if (FILES.some((f) => now.find((x) => x.name === `${f}.json`)?.sha !== before.shas[f])) throw new Conflict();
        }
        const base = await call<{ tree: { sha: string } }>(`git/commits/${parent}`);
        const made = await post<{ sha: string }>('git/trees', { base_tree: base.tree.sha, tree });
        const commit = await post<{ sha: string }>('git/commits', { message, tree: made.sha, parents: [parent] });
        try {
          await post(`git/refs/heads/${BRANCH}`, { sha: commit.sha, force: false }, 'PATCH');
          return commit.sha;
        } catch (e) {
          // Somebody else saved in the same second: look again
          if (attempt < 2 && e instanceof GitHubError && (e.status === 422 || e.status === 409)) continue;
          throw e;
        }
      }
    },
  };
}
export type GitHub = ReturnType<typeof github>;

const base64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve((r.result as string).split(',')[1]);
  r.onerror = () => reject(new Error('A photograph could not be read.'));
  r.readAsDataURL(blob);
});

/** Which commit the public site was built from. */
export const liveCommit = () => fetch(`${import.meta.env.BASE_URL}version.json?${Date.now()}`, { cache: 'no-store' })
  .then((r) => r.json()).then((v) => v.commit as string).catch(() => '');
