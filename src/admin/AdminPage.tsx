import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loading } from '@/components/States';
import type { Content, Photo } from '@/data/types';
import { useSeo } from '@/hooks';
import { imageFor, isPrepared } from '@/lib/image';
import { PREVIEW_KEY, type PreviewData } from '@/lib/preview';
import { validate, type Problem } from '@/lib/validate';
import { clearDraft, loadDraft, saveDraft, type Upload } from './draft';
import { Admin, Dialog, Form } from './Fields';
import { Conflict, FILES, github, GitHubError, liveCommit, REPO, type Snapshot, type Version } from './github';
import { ListSection } from './ListSection';
import { PhotosSection } from './PhotosSection';
import { lists, siteGroups, type ListName } from './schema';
import { forgetKey, savedKey, SignIn } from './SignIn';

type Section = keyof Content | 'history';
const NAV: { id: Section; label: string }[] = [
  { id: 'photos', label: 'Photographs' }, { id: 'site', label: 'Site and texts' }, { id: 'stories', label: 'Stories' }, { id: 'species', label: 'Species rooms' },
  { id: 'locations', label: 'Map locations' }, { id: 'achievements', label: 'Achievements' }, { id: 'categories', label: 'Gallery categories' }, { id: 'history', label: 'History' },
];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const imageOf = (p: Photo) => p.image ?? p.id;

export default function AdminPage() {
  useSeo('Control room', '');
  const [key, setKey] = useState(savedKey);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const m = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' });
    document.head.append(m);
    return () => m.remove();
  }, []);
  const out = useCallback((why = '') => { forgetKey(); setNotice(why); setKey(''); }, []);
  return key ? <Room key={key} token={key} onSignOut={out} /> : <SignIn onDone={setKey} notice={notice} />;
}

type Status = { kind: 'idle' } | { kind: 'busy'; text: string } | { kind: 'building'; commit: string } | { kind: 'live' } | { kind: 'slow' } | { kind: 'conflict' } | { kind: 'error'; text: string };

function Room({ token, onSignOut }: { token: string; onSignOut: (why?: string) => void }) {
  const api = useMemo(() => github(token), [token]);
  const [base, setBase] = useState<Snapshot | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [uploads, setUploads] = useState<Map<string, Upload>>(new Map());
  const [failed, setFailed] = useState('');
  const [restored, setRestored] = useState(false);
  const [section, setSection] = useState<Section>('photos');
  const [open, setOpen] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [problems, setProblems] = useState<Problem[]>([]);
  const [leaving, setLeaving] = useState<'discard' | 'signout' | null>(null);
  const main = useRef<HTMLElement>(null);

  const load = useCallback(async (keepDraft: boolean) => {
    setFailed('');
    try {
      const [snap, draft] = await Promise.all([api.load(), keepDraft ? loadDraft() : undefined]);
      setBase(snap);
      const kept = draft && !same(draft.content, snap.content) ? draft : undefined;
      setUploads(new Map(kept?.images.map(([n, u]) => [n, { ...u, url: URL.createObjectURL(u.blob) }])));
      setContent(kept?.content ?? snap.content);
      setRestored(!!kept);
      if (!kept) void clearDraft();
    } catch (e) {
      if (e instanceof GitHubError && e.status === 401) onSignOut(e.message);
      else setFailed((e as Error).message);
    }
  }, [api, onSignOut]);
  useEffect(() => { void load(true); }, [load]);

  const dirty = !!base && !!content && !same(base.content, content);
  const changed = base && content ? FILES.filter((n) => !same(base.content[n], content[n])) : [];
  // Only files that a photograph still points to are worth uploading
  const wanted = useMemo(() => { const names = new Set(content?.photos.map(imageOf)); return [...uploads].filter(([n]) => names.has(n)); }, [content, uploads]);

  useEffect(() => {
    if (!content || !base) return;
    const t = setTimeout(() => { if (dirty) void saveDraft({ content, images: wanted.map(([n, { blob, w, h }]) => [n, { blob, w, h }]) }); else void clearDraft(); }, 500);
    return () => clearTimeout(t);
  }, [content, base, dirty, wanted]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  // After publishing, wait until the public site is built from that commit
  useEffect(() => {
    if (status.kind !== 'building') return;
    let tries = 0;
    const t = setInterval(async () => {
      if ((await liveCommit()) === status.commit) setStatus({ kind: 'live' });
      else if (++tries > 45) setStatus({ kind: 'slow' });
    }, 8000);
    return () => clearInterval(t);
  }, [status]);

  const thumb = useCallback((p: Photo) => {
    const name = imageOf(p);
    const up = uploads.get(name);
    if (up) return up.url;
    if (!isPrepared(p) && p.image) return `https://raw.githubusercontent.com/${REPO}/main/originals/${name}.jpg`;
    return imageFor(p).src;
  }, [uploads]);

  const go = (s: Section, i: number | null = null) => { setSection(s); setOpen(i); scrollTo(0, 0); };
  const update = <K extends keyof Content>(name: K, value: Content[K]) => { setContent((c) => c && { ...c, [name]: value }); setProblems([]); setStatus((s) => (s.kind === 'building' ? s : { kind: 'idle' })); };

  async function publish(force = false) {
    if (!base || !content || !dirty) return;
    const found = validate(content);
    setProblems(found);
    if (found.length) { scrollTo(0, 0); return; }
    const labels = changed.map((n) => NAV.find((x) => x.id === n)!.label.toLowerCase());
    setStatus({ kind: 'busy', text: 'Saving' });
    try {
      const commit = await api.publish(base, content, new Map(wanted.map(([n, u]) => [n, u.blob])), `Update ${labels.join(', ')}`, force, (text) => setStatus({ kind: 'busy', text }));
      setBase(await api.load(commit));
      setRestored(false);
      void clearDraft();
      setStatus({ kind: 'building', commit });
    } catch (e) { setStatus(e instanceof Conflict ? { kind: 'conflict' } : { kind: 'error', text: (e as Error).message }); }
  }

  function openPreview() {
    if (!content) return;
    const found = validate(content);
    setProblems(found);
    if (found.length) { scrollTo(0, 0); return; }
    const data: PreviewData = { content, images: Object.fromEntries(content.photos.filter((p) => uploads.has(imageOf(p))).map((p) => { const u = uploads.get(imageOf(p))!; return [imageOf(p), { url: u.url, w: u.w, h: u.h }]; })) };
    try { localStorage.setItem(PREVIEW_KEY, JSON.stringify(data)); } catch { setStatus({ kind: 'error', text: 'This browser does not allow the preview to be stored.' }); return; }
    window.open(`${import.meta.env.BASE_URL}?preview`, 'wildlife-preview');
  }

  if (failed) return <main className="grid min-h-screen place-content-center gap-3 bg-bone p-6 text-ink"><h1 className="t-md">The website could not be loaded</h1><p>{failed}</p><div className="flex gap-6"><button type="button" className="a-main" onClick={() => void load(true)}>Try again</button><button type="button" className="a-link" onClick={() => onSignOut()}>Sign out</button></div></main>;
  if (!content || !base) return <Loading label="Opening the control room" />;

  const busy = status.kind === 'busy';
  const count = changed.length;
  return (
    <Admin.Provider value={{ content, thumb }}>
      <div className="min-h-screen bg-bone text-ink [color-scheme:light]">
        <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center gap-x-6 bg-forest px-4 py-1 text-bone sm:px-6">
          <p className="mr-auto font-display text-xl">{content.site.name}<span className="hidden text-ash sm:inline">, control room</span></p>
          <p className="hidden text-sm text-ash md:block" role="status">{status.kind === 'busy' ? status.text : status.kind === 'building' ? 'Published. The website updates in a minute or two.' : status.kind === 'live' ? 'Your changes are live.' : dirty ? 'Changes not published yet' : 'Everything is published'}</p>
          <button type="button" className="a-link hover:!text-lichen" onClick={openPreview}>Preview</button>
          <button type="button" className="a-main !bg-bone !text-ink" disabled={!dirty || busy} onClick={() => void publish()}>{busy ? 'Publishing' : 'Publish'}</button>
        </header>
        <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
          <nav aria-label="Control room" className="lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto lg:border-r lg:border-ink/15">
            <ul className="scroller flex gap-6 px-4 lg:block lg:px-6 lg:pt-6">
              {NAV.map((n) => <li key={n.id}><button type="button" aria-current={section === n.id || undefined} onClick={() => go(n.id)} className={`min-h-11 whitespace-nowrap ${section === n.id ? 'font-medium text-clay underline decoration-2 underline-offset-8' : 'hover:text-clay'}`}>{n.label}{changed.includes(n.id as keyof Content) && <span className="ml-2 inline-block size-2 rounded-full bg-clay" role="img" aria-label="changed" />}</button></li>)}
              <li className="lg:mt-8 lg:border-t lg:border-ink/15 lg:pt-4"><a className="flex min-h-11 items-center whitespace-nowrap hover:text-clay" href={import.meta.env.BASE_URL} target="wildlife-site">Open the website</a></li>
              {dirty && <li><button type="button" className="min-h-11 whitespace-nowrap hover:text-clay" onClick={() => setLeaving('discard')}>Discard changes</button></li>}
              <li><button type="button" className="min-h-11 whitespace-nowrap hover:text-clay" onClick={() => (dirty ? setLeaving('signout') : onSignOut())}>Sign out</button></li>
            </ul>
          </nav>
          <main ref={main} id="main" className="px-4 py-6 sm:px-8 lg:py-8">
            {restored && dirty && <p className="mb-6 bg-lichen/40 px-4 py-3">Your unpublished changes from last time are still here.</p>}
            {status.kind === 'live' && <p role="status" className="mb-6 bg-forest px-4 py-3 text-bone">Your changes are live. If you still see the old version, reload the website.</p>}
            {status.kind === 'building' && <p role="status" className="mb-6 bg-lichen/40 px-4 py-3">Saved. The website is being rebuilt, which takes a minute or two. You can keep working.</p>}
            {status.kind === 'slow' && <p role="alert" className="mb-6 bg-lichen/40 px-4 py-3">Your changes are saved, but the website has not updated yet. The site owner can see why under <a className="underline" href={`https://github.com/${REPO}/actions`} target="_blank" rel="noreferrer">Actions on GitHub</a>.</p>}
            {status.kind === 'error' && <p role="alert" className="mb-6 bg-[#f3d9cf] px-4 py-3">Not published. {status.text} Your changes are still here.</p>}
            {problems.length > 0 && <div role="alert" className="mb-6 bg-[#f3d9cf] px-4 py-3"><p className="font-medium">Finish these first:</p><ul>{problems.slice(0, 12).map((p, i) => <li key={i}><button type="button" className="py-1.5 text-left underline underline-offset-4" onClick={() => go(p.section, p.index ?? null)}>{p.where}: {p.message}</button></li>)}</ul>{problems.length > 12 && <p>And {problems.length - 12} more.</p>}</div>}

            <fieldset disabled={busy} className="min-w-0">
              {section === 'photos' && <PhotosSection photos={content.photos} onChange={(v) => update('photos', v)} onUpload={(n, u) => setUploads((m) => new Map(m).set(n, u))} open={open} setOpen={(i) => go('photos', i)} />}
              {section === 'site' && <div className="max-w-3xl space-y-14">{siteGroups.map((g) => <section key={g.title}><h1 className="t-md mb-5">{g.title}</h1><Form fields={g.fields} value={content.site} onChange={(v) => update('site', v)} /></section>)}</div>}
              {section in lists && <ListSection key={section} name={section as ListName} items={content[section as ListName]} onChange={(v) => update(section as ListName, v as never)} open={open} setOpen={(i) => go(section, i)} published={base.content} />}
              {section === 'history' && <History api={api} onPick={async (v) => { const old = await api.load(v.sha); setContent(old.content); setStatus({ kind: 'idle' }); setProblems([]); }} />}
            </fieldset>
          </main>
        </div>
        {count > 0 && <p className="sr-only" aria-live="polite">{count} sections changed</p>}
        {status.kind === 'conflict' && (
          <Dialog title="Somebody else published" onClose={() => setStatus({ kind: 'idle' })}>
            <p>The website changed after you started. Publishing now replaces their version of the sections you edited.</p>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2"><button type="button" className="a-main" onClick={() => void publish(true)}>Publish mine</button><button type="button" className="a-link" onClick={() => { setStatus({ kind: 'idle' }); void load(false); }}>Drop mine, load theirs</button></div>
          </Dialog>
        )}
        {leaving && (
          <Dialog title={leaving === 'discard' ? 'Discard every unpublished change?' : 'Sign out?'} onClose={() => setLeaving(null)}>
            <p>{leaving === 'discard' ? 'The control room goes back to what is on the website now.' : 'Your unpublished changes stay on this device until you sign in here again.'}</p>
            <div className="mt-5 flex gap-6"><button type="button" className="a-main" onClick={async () => { if (leaving === 'discard') { await clearDraft(); setContent(base.content); setUploads(new Map()); setProblems([]); setRestored(false); setLeaving(null); setOpen(null); } else onSignOut(); }}>{leaving === 'discard' ? 'Discard' : 'Sign out'}</button><button type="button" className="a-link" onClick={() => setLeaving(null)}>Cancel</button></div>
          </Dialog>
        )}
      </div>
    </Admin.Provider>
  );
}

function History({ api, onPick }: { api: ReturnType<typeof github>; onPick: (v: Version) => Promise<void> }) {
  const [all, setAll] = useState<Version[] | null>(null);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState('');
  useEffect(() => { api.history().then(setAll, (e) => setError(e.message)); }, [api]);
  return (
    <div className="max-w-3xl">
      <h1 className="t-md">History</h1>
      <p className="mt-1 text-stone">Every published version. Opening one loads it here, in place of unpublished changes. The website only changes when you publish it.</p>
      {error && <p role="alert" className="mt-4 text-[#a3321a]">{error}</p>}
      {!all && !error && <Loading label="Reading the history" />}
      <ul className="mt-5">{all?.map((v, i) => (
        <li key={v.sha} className="flex items-center justify-between gap-4 border-t border-ink/15 py-1.5 last:border-b">
          <span className="min-w-0"><span className="block truncate">{v.message}</span><span className="text-sm text-stone">{new Date(v.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span></span>
          {i === 0 ? <span className="shrink-0 text-sm text-stone">Newest</span> : <button type="button" className="a-link shrink-0" onClick={() => { setError(''); onPick(v).then(() => setPicked(v.sha), (e) => setError(e.message)); }}>{picked === v.sha ? 'Loaded, ready to publish' : 'Open this version'}</button>}
        </li>))}</ul>
    </div>
  );
}
