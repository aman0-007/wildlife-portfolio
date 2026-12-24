import { useRef, useState, type DragEvent, type PointerEvent } from 'react';
import type { Content, Photo } from '@/data/types';
import { usedBy } from '@/lib/validate';
import { ArrowLeft } from '@/components/Icons';
import { freeId, imageName, readImage, type Upload } from './draft';
import { Dialog, Form, Order, Thumb, useAdmin } from './Fields';
import { photoFields } from './schema';

interface Props {
  photos: Photo[];
  onChange: (p: Photo[]) => void;
  onUpload: (name: string, u: Upload) => void;
  open: number | null;
  setOpen: (i: number | null) => void;
}
const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif';

export function Delete({ what, uses, onDelete }: { what: string; uses: string[]; onDelete: () => void }) {
  const [ask, setAsk] = useState(false);
  return (
    <>
      <button type="button" className="a-link text-[#a3321a]" onClick={() => setAsk(true)}>Delete</button>
      {ask && (
        <Dialog title={uses.length ? 'Still in use' : `Delete “${what}”?`} onClose={() => setAsk(false)}>
          {uses.length ? <><p>“{what}” is used by {uses.join(', ')}. Choose something else there first.</p><button type="button" className="a-main mt-5" onClick={() => setAsk(false)}>Close</button></>
            : <><p>It leaves the website when you next publish. You can bring back an earlier version from History.</p><div className="mt-5 flex gap-6"><button type="button" className="a-main !bg-[#a3321a]" onClick={onDelete}>Delete</button><button type="button" className="a-link" onClick={() => setAsk(false)}>Keep it</button></div></>}
        </Dialog>
      )}
    </>
  );
}

export function PhotosSection({ photos, onChange, onUpload, open, setOpen }: Props) {
  const { content } = useAdmin();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const add = useRef<HTMLInputElement>(null);
  const drag = useRef<number | null>(null);
  const photo = open === null ? undefined : photos[open];

  async function addFiles(files: File[]) {
    if (!files.length) return;
    setBusy(true); setErrors([]);
    const made: Photo[] = [], failed: string[] = [];
    for (const f of files) {
      try {
        const up = await readImage(f);
        const title = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Untitled';
        const id = freeId(title, [...photos, ...made].map((p) => p.id));
        const image = imageName(id);
        onUpload(image, up);
        made.push({ id, image, title: title[0].toUpperCase() + title.slice(1), subject: '', description: '', alt: '', categories: content.categories[0] ? [content.categories[0].id] : [], location: content.locations[0]?.id ?? '', year: new Date().getFullYear() });
      } catch (e) { failed.push((e as Error).message); }
    }
    if (made.length) { onChange([...made, ...photos]); if (made.length === 1) setOpen(0); }
    setErrors(failed); setBusy(false);
  }
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); void addFiles([...e.dataTransfer.files]); };

  if (photo && open !== null) {
    const set = (p: Photo) => onChange(photos.map((x, i) => (i === open ? p : x)));
    return <PhotoEditor key={photo.id} photo={photo} set={set} content={content} onUpload={onUpload} onBack={() => setOpen(null)}
      onDelete={() => { setOpen(null); onChange(photos.filter((_, i) => i !== open)); }} at={open} count={photos.length}
      onMove={(to) => { const n = [...photos]; n.splice(to, 0, ...n.splice(open, 1)); onChange(n); setOpen(to); }} />;
  }

  const shown = photos.map((p, i) => ({ p, i })).filter(({ p }) => (!cat || (cat === '-' ? p.unlisted : p.categories.includes(cat))) && `${p.title} ${p.subject} ${p.latin ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }} onDrop={(e) => { if (e.dataTransfer.files.length) drop(e); }} className={over ? 'outline-4 outline-offset-8 outline-clay' : ''}>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="t-md mr-auto">Photographs</h1>
        <input ref={add} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { void addFiles([...(e.target.files ?? [])]); e.target.value = ''; }} />
        <button type="button" className="a-main" disabled={busy} onClick={() => add.current?.click()}>{busy ? 'Reading photographs' : 'Add photographs'}</button>
      </div>
      <p className="mt-1 text-stone">Choose files or drop them here. The gallery follows this order: drag a photograph to move it.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <input type="search" className="a-input max-w-xs" aria-label="Search photographs" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="a-input !w-auto" aria-label="Show" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All {photos.length}</option>{content.categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}<option value="-">Hidden from the gallery</option></select>
      </div>
      {errors.map((e) => <p key={e} role="alert" className="mt-3 text-[#a3321a]">{e}</p>)}
      <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-5">
        {shown.map(({ p, i }) => (
          <li key={p.id} draggable onDragStart={(e) => { drag.current = i; e.dataTransfer.effectAllowed = 'move'; }} onDragOver={(e) => drag.current !== null && e.preventDefault()} onDragEnd={() => { drag.current = null; }}
            onDrop={(e) => { const from = drag.current; if (from === null) return; e.preventDefault(); drag.current = null; const n = [...photos]; n.splice(i, 0, ...n.splice(from, 1)); onChange(n); }}>
            <button type="button" onClick={() => setOpen(i)} className="block w-full text-left"><Thumb id={p.id} className={`aspect-[4/3] w-full ${p.unlisted ? 'opacity-50' : ''}`} /><span className="mt-2 block truncate font-medium">{p.title || 'Untitled'}</span><span className="block truncate text-sm text-stone">{p.subject || 'Needs a subject'}{p.unlisted && ', hidden'}</span></button>
          </li>
        ))}
      </ul>
      {!shown.length && <p className="py-16 text-center text-stone">{photos.length ? 'No photograph matches.' : 'No photographs yet. Add the first one.'}</p>}
    </div>
  );
}

function PhotoEditor({ photo, set, content, onUpload, onBack, onDelete, at, count, onMove }: { photo: Photo; set: (p: Photo) => void; content: Content; onUpload: Props['onUpload']; onBack: () => void; onDelete: () => void; at: number; count: number; onMove: (to: number) => void }) {
  const { thumb } = useAdmin();
  const file = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [x, y] = (photo.focus ?? '50% 50%').split(' ').map(parseFloat);
  async function replace(f?: File) {
    if (!f) return;
    try {
      const up = await readImage(f);
      const image = imageName(photo.id);
      onUpload(image, up);
      // The new file is the photographer's own, so the sample's origin and credit no longer apply
      const { source: _source, credit: _credit, focus: _focus, ...rest } = photo;
      set({ ...rest, image });
      setError('');
    } catch (e) { setError((e as Error).message); }
  }
  const point = (e: PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); const pc = (v: number, size: number) => Math.round(Math.min(100, Math.max(0, (v / size) * 100))); set({ ...photo, focus: `${pc(e.clientX - r.left, r.width)}% ${pc(e.clientY - r.top, r.height)}%` }); };
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6"><button type="button" className="flex min-h-11 items-center gap-3 hover:text-clay" onClick={onBack}><ArrowLeft /> All photographs</button>
        <span className="flex items-center gap-2 text-sm text-stone">Position {at + 1} of {count}<Order at={at} count={count} what="photograph" onMove={onMove} /></span></div>
      <h1 className="t-md mt-2">{photo.title || 'Untitled'}</h1>
      <div className="mt-5 grid items-start gap-8 xl:grid-cols-2">
        <div className="xl:sticky xl:top-24">
          <div className="relative w-fit cursor-crosshair" onPointerDown={point}>
            <img src={thumb(photo)} alt="" draggable={false} className="max-h-[60vh] max-w-full select-none bg-ink/10" />
            <span aria-hidden className="pointer-events-none absolute -ml-3.5 -mt-3.5 size-7 rounded-full border-2 border-white bg-black/30" style={{ left: `${x}%`, top: `${y}%` }} />
          </div>
          <p className="mt-2 text-sm text-stone">Click the most important point. It stays in view wherever the photograph is cropped.</p>
          <input ref={file} type="file" accept={ACCEPT} hidden onChange={(e) => { void replace(e.target.files?.[0]); e.target.value = ''; }} />
          <div className="mt-2 flex gap-6"><button type="button" className="a-main" onClick={() => file.current?.click()}>Replace image</button><Delete what={photo.title} uses={usedBy(content, 'photo', photo.id)} onDelete={onDelete} /></div>
          {error && <p role="alert" className="mt-2 text-[#a3321a]">{error}</p>}
          {photo.credit && <p className="mt-3 text-sm text-stone">Sample photograph by {photo.credit.name}. The credit goes away when you replace the image.</p>}
        </div>
        <Form fields={photoFields} value={photo} onChange={set} />
      </div>
    </div>
  );
}
