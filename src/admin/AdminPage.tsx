import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Close } from '@/components/Icons';
import { Loading } from '@/components/States';
import type { Content, Photo } from '@/data/types';
import { useSeo } from '@/hooks';
import { imageFor, isPrepared } from '@/lib/image';
import { FRAME_NAME, PREVIEW_KEY, type PreviewData } from '@/lib/preview';
import { isDate } from '@/lib/dates';
import { validate } from '@/lib/validate';
import { describe, message } from './changes';
import { clearDraft, freeId, imageName, loadDraft, readImage, saveDraft, type Upload } from './draft';
import { Admin, Dialog, Form } from './Fields';
import { complete, Conflict, github, GitHubError, liveCommit, REPO, type Snapshot, type Version } from './github';
import { EntryForm, ListSection, newEntry } from './ListSection';
import { PhotoForm, PhotosSection } from './PhotosSection';
import { groupOf, lists, siteGroups, type ListName } from './schema';
import { forgetKey, savedKey, SignIn } from './SignIn';

type View = 'website' | 'prints' | keyof Content | 'history';
/** The entry whose form is open. For texts, the index is the group. */
interface Target { section: keyof Content; index: number; field?: string }
const NAV: { id: View; label: string }[] = [
  { id: 'website', label: 'Website' }, { id: 'photos', label: 'Photographs' }, { id: 'prints', label: 'Prints' }, { id: 'trips', label: 'Calendar' }, { id: 'stories', label: 'Stories' }, { id: 'species', label: 'Species rooms' },
  { id: 'locations', label: 'Places' }, { id: 'achievements', label: 'Achievements' }, { id: 'site', label: 'Texts' }, { id: 'history', label: 'History' },
];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const imageOf = (p: Photo) => p.image ?? p.id;
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** Fills in what a visitor using a screen reader needs, where it was left empty. */
const finish = (c: Content): Content => ({ ...c, photos: c.photos.map((p) => { const place = c.locations.find((l) => l.id === p.location); return p.alt.trim() ? p : { ...p, alt: `${p.subject.trim() || p.title}${place ? `, ${place.name}, ${place.country}` : ''}` }; }) });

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

const HEX = /^#[0-9a-f]{6}$/i;
/** Leaves out entries that are too unfinished to draw. */
function showable(c: Content): Content {
  const has = new Set(c.photos.map((p) => p.id));
  return {
    ...c,
    species: c.species.filter((s) => has.has(s.cover)),
    stories: c.stories.filter((s) => has.has(s.cover)),
    locations: c.locations.filter((l) => l.name && Math.abs(l.lat) <= 90 && Math.abs(l.lon) <= 180),
    trips: c.trips.filter((t) => isDate(t.from) && isDate(t.to) && t.to >= t.from),
    site: { ...c.site, prints: { ...c.site.prints, sizes: c.site.prints.sizes.filter((x) => x.long >= 10), frames: c.site.prints.frames.filter((x) => HEX.test(x.color)), walls: c.site.prints.walls.filter((x) => HEX.test(x.color)) }, day: { moments: c.site.day.moments.filter((m) => /^\d{1,2}:\d\d$/.test(m.time)) } },
  };
}

type Status = { kind: 'idle' } | { kind: 'busy'; text: string } | { kind: 'building'; commit: string } | { kind: 'live' } | { kind: 'slow' } | { kind: 'conflict' } | { kind: 'error'; text: string };

function Room({ token, onSignOut }: { token: string; onSignOut: (why?: string) => void }) {
  const api = useMemo(() => github(token), [token]);
  const [base, setBase] = useState<Snapshot | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [past, setPast] = useState<Content[]>([]);
  const [future, setFuture] = useState<Content[]>([]);
  const [uploads, setUploads] = useState<Map<string, Upload>>(new Map());
  const [failed, setFailed] = useState('');
  const [view, setView] = useState<View>('website');
  const [target, setTarget] = useState<Target | null>(null);
  const [cameFrom, setCameFrom] = useState<Target | null>(null);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [toast, setToast] = useState<{ text: string; undo?: boolean } | null>(null);
  const [dialog, setDialog] = useState<'publish' | 'discard' | 'signout' | null>(null);
  const [phone, setPhone] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const panel = useRef<HTMLElement>(null);
  const latest = useRef<Content | null>(null);
  const lastEdit = useRef({ tag: '', time: 0 });
  latest.current = content;

  const load = useCallback(async (keepDraft: boolean) => {
    setFailed('');
    try {
      const [snap, draft] = await Promise.all([api.load(), keepDraft ? loadDraft() : undefined]);
      setBase(snap);
      const kept = draft && !same(draft.content, snap.content) ? draft : undefined;
      if (kept) complete(kept.content, snap.content);
      setUploads(new Map(kept?.images.map(([n, u]) => [n, { ...u, url: URL.createObjectURL(u.blob) }])));
      setContent(kept?.content ?? snap.content);
      setPast([]); setFuture([]);
      if (kept) setToast({ text: 'Your unpublished changes from last time are still here.' });
      else void clearDraft();
    } catch (e) {
      if (e instanceof GitHubError && e.status === 401) onSignOut(e.message);
      else setFailed((e as Error).message);
    }
  }, [api, onSignOut]);
  useEffect(() => { void load(true); }, [load]);

  // Every change goes through here, so that all of them can be undone. Typing in one form counts as one step.
  const change = useCallback((next: Content, tag: string) => {
    const before = latest.current!;
    const { tag: was, time } = lastEdit.current;
    if (tag !== was || Date.now() - time > 1200) setPast((p) => [...p.slice(-99), before]);
    lastEdit.current = { tag, time: Date.now() };
    latest.current = next;
    setFuture([]); setContent(next);
    setStatus((s) => (s.kind === 'building' || s.kind === 'busy' ? s : { kind: 'idle' }));
  }, []);
  const update = <K extends keyof Content>(name: K, value: Content[K], tag: string = Math.random().toString()) => change({ ...latest.current!, [name]: value }, tag);
  const travel = useCallback((from: Content[], setFrom: typeof setPast, setTo: typeof setPast) => {
    const next = from.at(-1);
    if (!next) return;
    const now = latest.current!;
    setFrom(from.slice(0, -1)); setTo((t) => [...t, now]);
    lastEdit.current.tag = '';
    latest.current = next;
    setContent(next); setToast(null);
    // The open form may belong to an entry that is gone again
    setTarget((t) => (t && t.section !== 'site' && !same((now[t.section] as object[]).length, (next[t.section] as object[]).length) ? null : t));
  }, []);
  const undo = useCallback(() => travel(past, setPast, setFuture), [travel, past]);
  const redo = useCallback(() => travel(future, setFuture, setPast), [travel, future]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || dialog) return;
      const k = e.key.toLowerCase();
      if (k === 'z' || k === 'y') { e.preventDefault(); if (k === 'y' || e.shiftKey) redo(); else undo(); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [undo, redo, dialog]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 8000); return () => clearTimeout(t); }, [toast]);

  const dirty = !!base && !!content && !same(base.content, content);
  const changes = useMemo(() => (base && content ? describe(base.content, content) : []), [base, content]);
  const problems = useMemo(() => (content ? validate(finish(content)) : []), [content]);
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

  // The website in the frame follows every change
  const draft = useMemo((): PreviewData | null => content && {
    content: showable(content),
    images: Object.fromEntries(content.photos.flatMap((p) => {
      const u = uploads.get(imageOf(p));
      if (u) return [[imageOf(p), { url: u.url, w: u.w, h: u.h }]];
      return !isPrepared(p) && p.image ? [[p.image, { url: thumb(p), w: 3, h: 2 }]] : [];
    })),
  }, [content, uploads, thumb]);
  const send = useCallback(() => { if (window.__wildlifeDraft) frame.current?.contentWindow?.postMessage({ type: 'draft', draft: window.__wildlifeDraft }, location.origin); }, []);
  useLayoutEffect(() => {
    if (!draft) return;
    window.__wildlifeDraft = draft;
    const t = setTimeout(send, 90);
    return () => clearTimeout(t);
  }, [draft, send]);
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === 'ready') send();
      if (e.data?.type !== 'edit') return;
      const [section, key] = (e.data.target as string).split(':') as [keyof Content, string];
      const c = latest.current!;
      setCameFrom(null);
      if (section === 'site') { setTarget({ section, index: groupOf(key), field: key }); return; }
      const list = c[section] as { id?: string; slug?: string }[];
      const index = section === 'achievements' ? Number(key) : list.findIndex((x) => (x.id ?? x.slug) === key);
      if (list[index]) setTarget({ section, index });
    };
    addEventListener('message', hear);
    return () => removeEventListener('message', hear);
  }, [send]);
  // Bring the field that was clicked into view
  useEffect(() => {
    if (!target) return;
    const el = target.field && panel.current?.querySelector<HTMLElement>(`[data-path="${target.field}"]`);
    if (!el) { panel.current?.scrollTo(0, 0); return; }
    el.scrollIntoView({ block: 'start' });
    el.querySelector<HTMLElement>('input:not([type=file]), textarea')?.focus({ preventScroll: true });
  }, [target]);

  const go = (v: View) => { setView(v); setTarget(null); setCameFrom(null); scrollTo(0, 0); };
  const show = (t: Target) => { setTarget(t); setCameFrom(null); };

  async function addPhotos(files: File[]) {
    const made: Photo[] = [], errors: string[] = [];
    const next = new Map<string, Upload>();
    for (const f of files) {
      try {
        const up = await readImage(f);
        const title = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Untitled';
        const id = freeId(title, [...latest.current!.photos, ...made].map((p) => p.id));
        const image = imageName(id), first = latest.current!.categories[0];
        next.set(image, up);
        made.push({ id, image, title: title[0].toUpperCase() + title.slice(1), subject: '', description: '', alt: '', categories: first ? [first.id] : [], location: '', year: new Date(f.lastModified || Date.now()).getFullYear() });
      } catch (e) { errors.push((e as Error).message); }
    }
    if (made.length) { setUploads((m) => new Map([...m, ...next])); update('photos', [...made, ...latest.current!.photos]); setTarget((t) => (t?.section === 'photos' ? { ...t, index: t.index + made.length } : t)); }
    return { ids: made.map((p) => p.id), errors };
  }
  function add(name: ListName) {
    const list = latest.current![name] as object[];
    const back = target;
    update(name, [...list, newEntry(name, latest.current!)] as never);
    setTarget({ section: name, index: list.length });
    setCameFrom(back);
  }
  function remove(t: Target, what: string) {
    setTarget(null);
    update(t.section, (latest.current![t.section] as object[]).filter((_, i) => i !== t.index) as never);
    setToast({ text: `“${what}” deleted.`, undo: true });
  }

  async function publish(force = false) {
    if (!base || !content || !dirty || problems.length) return;
    const final = finish(content);
    setDialog(null);
    setStatus({ kind: 'busy', text: 'Saving' });
    try {
      const commit = await api.publish(base, final, new Map(wanted.map(([n, u]) => [n, u.blob])), message(changes), force, (text) => setStatus({ kind: 'busy', text }));
      const snap = await api.load(commit);
      setBase(snap); setContent(snap.content); setPast([]); setFuture([]);
      void clearDraft();
      setStatus({ kind: 'building', commit });
    } catch (e) { setStatus(e instanceof Conflict ? { kind: 'conflict' } : { kind: 'error', text: (e as Error).message }); }
  }
  function fullPreview() {
    try { localStorage.setItem(PREVIEW_KEY, JSON.stringify(draft)); } catch { setToast({ text: 'This browser does not allow the preview to be stored.' }); return; }
    window.open(`${import.meta.env.BASE_URL}?preview`, 'wildlife-preview');
  }

  if (failed) return <main className="grid min-h-screen place-content-center gap-3 bg-bone p-6 text-ink"><h1 className="t-md">The website could not be loaded</h1><p>{failed}</p><div className="flex gap-6"><button type="button" className="a-main" onClick={() => void load(true)}>Try again</button><button type="button" className="a-link" onClick={() => onSignOut()}>Sign out</button></div></main>;
  if (!content || !base) return <Loading label="Opening the control room" />;

  const busy = status.kind === 'busy';
  const unfinished = new Set(problems.filter((p) => p.section === 'photos').map((p) => p.index!));
  const items = target ? (content[target.section] as Record<string, any>[]) : [];
  let form: ReactNode = null, title = '';
  if (target?.section === 'site') {
    const g = siteGroups[target.index];
    title = g.title;
    form = <Form fields={g.fields} value={content.site} onChange={(v) => update('site', v, `site${target.index}`)} />;
  } else if (target?.section === 'photos' && items[target.index]) {
    const p = content.photos[target.index];
    title = p.title || 'Untitled';
    form = <PhotoForm photo={p} content={content} at={target.index} count={items.length} onUpload={(n, u) => setUploads((m) => new Map(m).set(n, u))}
      set={(v) => update('photos', latest.current!.photos.map((x) => (x.id === v.id ? v : x)), `photo${p.id}`)} onDelete={() => remove(target, title)}
      onMove={(to) => { const n = [...content.photos]; n.splice(to, 0, ...n.splice(target.index, 1)); update('photos', n); setTarget({ section: 'photos', index: to }); }} />;
  } else if (target && items[target.index]) {
    const name = target.section as ListName;
    title = items[target.index][lists[name].name] || `New ${lists[name].item}`;
    form = <EntryForm name={name} items={items} at={target.index} published={base.content} onChange={(v) => update(name, v as never, `${name}${target.index}`)} onDelete={() => remove(target, title)} />;
  }
  const words = status.kind === 'busy' ? status.text : status.kind === 'building' ? 'Published. The website updates in a minute or two.' : status.kind === 'live' ? 'Your changes are live.' : dirty ? count(changes.length || 1, 'unpublished change') : 'Everything is published';

  return (
    <Admin.Provider value={{ content, thumb, addPhotos, create: add }}>
      <div className="flex min-h-screen flex-col bg-bone text-ink [color-scheme:light]">
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-x-4 bg-forest px-4 text-bone sm:px-6">
          <p className="mr-auto truncate font-display text-xl">{content.site.name}</p>
          <p className="hidden text-sm text-ash md:block" role="status">{words}</p>
          <span className="flex"><button type="button" className="a-icon hover:!text-lichen" aria-label="Undo" title="Undo" disabled={!past.length || busy} onClick={undo}><Turn /></button><button type="button" className="a-icon -scale-x-100 hover:!text-lichen" aria-label="Redo" title="Redo" disabled={!future.length || busy} onClick={redo}><Turn /></button></span>
          <button type="button" className="a-main !bg-bone !text-ink" disabled={!dirty || busy} onClick={() => setDialog('publish')}>{busy ? 'Publishing' : 'Publish'}</button>
        </header>
        <nav aria-label="Control room" className="sticky top-16 z-20 border-b border-ink/15 bg-bone">
          <ul className="scroller flex gap-6 px-4 sm:px-6">
            {NAV.map((n) => <li key={n.id}><button type="button" aria-current={view === n.id || undefined} onClick={() => go(n.id)} className={`min-h-12 whitespace-nowrap border-b-2 ${view === n.id || (n.id === 'photos' && view === 'categories') ? 'border-clay font-medium text-clay' : 'border-transparent hover:text-clay'}`}>{n.label}{n.id === 'photos' && unfinished.size > 0 && <span className="ml-2 rounded-full bg-[#a3321a] px-2 py-0.5 text-xs text-white" title="Photographs that need details">{unfinished.size}</span>}</button></li>)}
            <li className="ml-auto flex gap-6 pl-6 text-stone">{dirty && <button type="button" className="min-h-12 whitespace-nowrap hover:text-clay" onClick={() => setDialog('discard')}>Discard changes</button>}<button type="button" className="min-h-12 whitespace-nowrap hover:text-clay" onClick={() => (dirty ? setDialog('signout') : onSignOut())}>Sign out</button></li>
          </ul>
        </nav>
        {status.kind === 'slow' && <p role="alert" className="bg-lichen/40 px-6 py-3">Your changes are saved, but the website has not updated yet. The site owner can see why under <a className="underline" href={`https://github.com/${REPO}/actions`} target="_blank" rel="noreferrer">Actions on GitHub</a>.</p>}
        {status.kind === 'error' && <p role="alert" className="bg-[#f3d9cf] px-6 py-3">Not published. {status.text} Your changes are still here.</p>}
        {(status.kind === 'building' || status.kind === 'live') && <p className="bg-lichen/40 px-6 py-3 md:hidden">{words}</p>}

        <div className={`flex-1 ${form ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_27rem]' : ''}`}>
          <main id="main" className="min-w-0">
            <div className={view === 'website' ? '' : 'hidden'}>
              <div className="flex min-h-12 flex-wrap items-center gap-x-6 px-4 text-[0.95rem] sm:px-6">
                <p className="mr-auto">Click anything on the page to change it.</p>
                <button type="button" className="a-link hidden sm:block" onClick={() => setPhone(!phone)}>{phone ? 'See it on a computer' : 'See it on a phone'}</button>
                <button type="button" className="a-link" onClick={fullPreview}>Open full size</button>
              </div>
              <iframe ref={frame} name={FRAME_NAME} title="Your website, with unpublished changes" src={import.meta.env.BASE_URL} className={`mx-auto block h-[calc(100vh-10rem)] bg-char ${phone ? 'w-[390px] max-w-full' : 'w-full'}`} />
            </div>
            {view !== 'website' && (
              <fieldset disabled={busy} className="min-w-0 px-4 py-6 sm:px-6 lg:py-8">
                {view === 'photos' && <PhotosSection photos={content.photos} open={target?.section === 'photos' ? target.index : undefined} unfinished={unfinished} onCategories={() => go('categories')} onOpen={(index) => show({ section: 'photos', index })}
                  onChange={(v, say) => { const id = target?.section === 'photos' ? content.photos[target.index]?.id : ''; update('photos', v); if (id) { const at = v.findIndex((p) => p.id === id); setTarget(at < 0 ? null : { section: 'photos', index: at }); } if (say) setToast({ text: `${say}.`, undo: true }); }} />}
                {view === 'prints' && <div className="max-w-3xl"><h1 className="t-md">Prints</h1><p className="mb-6 mt-1 text-stone">What visitors can choose from when they hang a photograph on the wall.</p><Form fields={siteGroups[groupOf('prints')].fields} value={content.site} onChange={(v) => update('site', v, 'prints')} /></div>}
                {view === 'trips' && <p className="mb-5 max-w-3xl">Trips leave the website the day after they end. The photograph and line for each month are under <button type="button" className="a-link" onClick={() => show({ section: 'site', index: groupOf('year'), field: 'year.months' })}>the twelve months</button>.</p>}
                {view === 'site' && <div className="max-w-3xl"><h1 className="t-md">Texts</h1><ul className="mt-5">{siteGroups.map((g, index) => <li key={g.title} className="border-t border-ink/15 last:border-b"><button type="button" onClick={() => show({ section: 'site', index })} className={`block w-full py-3 text-left hover:text-clay ${target?.section === 'site' && target.index === index ? 'text-clay' : ''}`}><span className="block font-display text-xl">{g.title}</span><span className="text-sm text-stone">{g.about}</span></button></li>)}</ul></div>}
                {view in lists && <ListSection key={view} name={view as ListName} items={content[view as ListName]} open={target?.section === view ? target.index : undefined} onOpen={(index) => show({ section: view as ListName, index })} onAdd={() => { add(view as ListName); setCameFrom(null); }} onChange={(v) => { update(view as ListName, v as never); setTarget(null); }} />}
                {view === 'history' && <History api={api} onPick={async (v) => { const old = await api.load(v.sha, latest.current!); setTarget(null); change(old.content, 'history'); }} />}
              </fieldset>
            )}
          </main>
          {form && (
            <aside ref={panel} aria-label={`Edit ${title}`} className="fixed inset-x-0 bottom-0 z-30 h-[68vh] overflow-y-auto border-t border-ink/20 bg-[#f8f6f1] shadow-[0_-8px_30px_rgb(0_0_0/0.18)] lg:sticky lg:top-28 lg:z-10 lg:h-[calc(100vh-7rem)] lg:border-l lg:border-t-0 lg:shadow-none">
              <div className="sticky top-0 z-10 flex min-h-14 items-center bg-[#f8f6f1] pl-5 pr-2">
                <h2 className="mr-auto truncate text-2xl">{title}</h2>
                {target!.section === 'photos' && view === 'photos' && <><button type="button" className="a-icon" aria-label="Previous photograph" disabled={!target!.index} onClick={() => show({ section: 'photos', index: target!.index - 1 })}><ArrowLeft /></button><button type="button" className="a-icon" aria-label="Next photograph" disabled={target!.index === items.length - 1} onClick={() => show({ section: 'photos', index: target!.index + 1 })}><ArrowRight /></button></>}
                <button type="button" className="a-icon" aria-label="Close" onClick={() => { setTarget(cameFrom); setCameFrom(null); }}><Close /></button>
              </div>
              <fieldset disabled={busy} key={`${target!.section}${target!.section === 'photos' ? content.photos[target!.index].id : target!.index}`} className="min-w-0 px-5 pb-8">
                {cameFrom && <button type="button" className="a-link mb-3" onClick={() => { setTarget(cameFrom); setCameFrom(null); }}>Done, back to what I was editing</button>}
                {form}
              </fieldset>
            </aside>
          )}
        </div>

        {toast && <p role="status" className="fixed bottom-5 left-1/2 z-40 flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-5 bg-ink px-5 py-2.5 text-bone">{toast.text}{toast.undo && <button type="button" className="a-link hover:!text-lichen" onClick={undo}>Undo</button>}</p>}
        {dialog === 'publish' && (
          <Dialog title={problems.length ? 'Almost ready' : 'Publish to the website?'} onClose={() => setDialog(null)}>
            {problems.length > 0 ? (
              <><p>Finish {problems.length === 1 ? 'this' : 'these'} first:</p><ul className="mt-2">{problems.slice(0, 12).map((p, i) => <li key={i}><button type="button" className="min-h-11 py-1.5 text-left underline underline-offset-4 hover:text-clay" onClick={() => { setDialog(null); setView((v) => (v === 'website' ? v : p.section)); setCameFrom(null); setTarget({ section: p.section, index: p.index ?? 0 }); }}>{p.where}: {p.message}</button></li>)}</ul>{problems.length > 12 && <p>And {problems.length - 12} more.</p>}</>
            ) : (
              <><ul className="max-h-[45vh] list-disc space-y-1 overflow-y-auto pl-5">{(changes.length ? changes : ['Small changes']).map((c, i) => <li key={i}>{c}</li>)}</ul><p className="mt-4 text-stone">Visitors see this in a minute or two. You can bring back an earlier version from History.</p>
                <div className="mt-5 flex gap-6"><button type="button" className="a-main" onClick={() => void publish()}>Publish now</button><button type="button" className="a-link" onClick={() => setDialog(null)}>Keep editing</button></div></>
            )}
          </Dialog>
        )}
        {status.kind === 'conflict' && (
          <Dialog title="Somebody else published" onClose={() => setStatus({ kind: 'idle' })}>
            <p>The website changed after you started. Publishing now replaces their version of the sections you edited.</p>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2"><button type="button" className="a-main" onClick={() => void publish(true)}>Publish mine</button><button type="button" className="a-link" onClick={() => { setStatus({ kind: 'idle' }); setTarget(null); void load(false); }}>Drop mine, load theirs</button></div>
          </Dialog>
        )}
        {(dialog === 'discard' || dialog === 'signout') && (
          <Dialog title={dialog === 'discard' ? 'Discard every unpublished change?' : 'Sign out?'} onClose={() => setDialog(null)}>
            <p>{dialog === 'discard' ? 'The control room goes back to what is on the website now.' : 'Your unpublished changes stay on this device until you sign in here again.'}</p>
            <div className="mt-5 flex gap-6"><button type="button" className="a-main" onClick={() => { if (dialog === 'signout') { onSignOut(); return; } setTarget(null); setDialog(null); change(base.content, 'discard'); setToast({ text: 'Changes discarded.', undo: true }); }}>{dialog === 'discard' ? 'Discard' : 'Sign out'}</button><button type="button" className="a-link" onClick={() => setDialog(null)}>Cancel</button></div>
          </Dialog>
        )}
      </div>
    </Admin.Provider>
  );
}

const Turn = () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M7 4 3 8l4 4M3.5 8H12a4.500 4.500 0 0 1 0 9H8" /></svg>;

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
