import { useState, type FormEvent } from 'react';
import { github, GitHubError, REPO } from './github';

const KEY = 'wildlife-admin-key';
export const savedKey = () => { try { return sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
export const forgetKey = () => { try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch { /* storage is off */ } };

export function SignIn({ onDone, notice }: { onDone: (key: string) => void; notice?: string }) {
  const [key, setKey] = useState('');
  const [keep, setKeep] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(notice ?? '');
  async function submit(e: FormEvent) {
    e.preventDefault();
    const k = key.trim();
    if (!k) { setError('Enter your access key.'); return; }
    setBusy(true); setError('');
    try {
      await github(k).checkAccess();
      try { (keep ? localStorage : sessionStorage).setItem(KEY, k); } catch { /* storage is off: signed in until reload */ }
      onDone(k);
    } catch (x) { setError(x instanceof GitHubError ? x.message : 'Something went wrong. Try again.'); setBusy(false); }
  }
  return (
    <main className="grid min-h-screen place-items-center bg-bone [color-scheme:light] px-5 py-12 text-ink">
      <div className="w-full max-w-md">
        <h1 className="t-lg">Control room</h1>
        <p className="mt-3">Change every photograph and every word on the website. Nothing goes public until you press Publish.</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <div><label htmlFor="access-key" className="block font-medium">Access key</label>
            <input id="access-key" type="password" autoComplete="current-password" className="a-input mt-1.5" value={key} onChange={(e) => setKey(e.target.value)} aria-invalid={!!error} aria-describedby={error ? 'key-error' : undefined} /></div>
          {error && <p id="key-error" role="alert" className="text-[#a3321a]">{error}</p>}
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-clay" checked={keep} onChange={(e) => setKeep(e.target.checked)} />Keep me signed in on this device</label>
          <button type="submit" className="a-main w-full" disabled={busy}>{busy ? 'Checking' : 'Sign in'}</button>
        </form>
        <details className="mt-8">
          <summary className="min-h-11 cursor-pointer py-2 font-medium">For the site owner: making an access key</summary>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Signed in to GitHub as the owner of {REPO}, open <a className="underline" target="_blank" rel="noreferrer" href="https://github.com/settings/personal-access-tokens/new">new fine-grained token</a>.</li>
            <li>Name it after the person, and choose when it expires.</li>
            <li>Under Repository access, choose “Only select repositories” and pick {REPO.split('/')[1]}.</li>
            <li>Under Permissions, add Contents with “Read and write”. Nothing else is needed.</li>
            <li>Generate it, and give it to that person privately, like a password. Delete it on GitHub to end their access.</li>
          </ol>
        </details>
      </div>
    </main>
  );
}
