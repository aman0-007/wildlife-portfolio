import { useRef, useState, type PointerEvent } from 'react';
import type { Content, Photo } from '@/data/types';
import { usedBy } from '@/lib/validate';
import { imageName, readImage, type Upload } from './draft';
import { ACCEPT, Dialog, Form, Order, Thumb, useAdmin } from './Fields';
import { categoryOptions, photoFields, photoMore, placeOptions, speciesOptions } from './schema';

export function Delete({ what, uses, onDelete }: { what: string; uses: string[]; onDelete: () => void }) {
  const [blocked, setBlocked] = useState(false);
  return (
    <>
      <button type="button" className="a-link text-[#a3321a]" onClick={() => (uses.length ? setBlocked(true) : onDelete())}>Delete</button>
      {blocked && <Dialog title="Still in use" onClose={() => setBlocked(false)}><p>“{what}” is used by {uses.join(', ')}. Choose something else there first.</p><button type="button" className="a-main mt-5" onClick={() => setBlocked(false)}>Close</button></Dialog>}
    </>
  );
}

interface Props {
  photos: Photo[];
  onChange: (p: Photo[], say?: string) => void;
  open?: number;
  onOpen: (i: number) => void;
  /** Photographs that cannot be published yet. */
  unfinished: Set<number>;
  onCategories: () => void;
}

export function PhotosSection({ photos, onChange, open, onOpen, unfinished, onCategories }: Props) {
  const { content, addPhotos } = useAdmin();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[] | null>(null);
  const add = useRef<HTMLInputElement>(null);
  const drag = useRef<number | null>(null);

  async function addFiles(files: File[]) {
    if (!files.length) return;
    setBusy(true); setNotes([]); setQ(''); setCat('');
    const { ids, errors } = await addPhotos(files);
    setNotes(errors); setBusy(false);
    if (ids.length === 1) onOpen(0);
    else if (ids.length) setSelected(ids);
  }
  const bulk = (fn: (p: Photo) => Photo) => onChange(photos.map((p) => (selected!.includes(p.id) ? fn(p) : p)));
  function removeSelected() {
    const used = selected!.filter((id) => usedBy(content, 'photo', id).length), gone = selected!.filter((id) => !used.includes(id));
    if (gone.length) onChange(photos.filter((p) => !gone.includes(p.id)), `${gone.length} deleted`);
    setNotes(used.length ? [`${used.length} not deleted, because the website still uses them: ${used.map((id) => photos.find((p) => p.id === id)!.title).join(', ')}.`] : []);
    setSelected(used.length ? used : null);
  }

  const shown = photos.map((p, i) => ({ p, i })).filter(({ p, i }) => (!cat || (cat === '-' ? p.unlisted : cat === '!' ? unfinished.has(i) : p.categories.includes(cat))) && `${p.title} ${p.subject} ${p.latin ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  const Bulk = ({ label, options, apply }: { label: string; options: { value: string; label: string }[]; apply: (v: string) => void }) => (
    <select className="a-input !w-auto" aria-label={label} value="" onChange={(e) => apply(e.target.value)}><option value="">{label}</option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
  );
  return (
    <div onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); setOver(false); void addFiles([...e.dataTransfer.files]); } }} className={`min-h-[70vh] ${over ? 'outline-4 outline-offset-8 outline-clay' : ''}`}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <h1 className="t-md mr-auto">Photographs</h1>
        <button type="button" className="a-link" onClick={onCategories}>Categories</button>
        <button type="button" className="a-link" aria-pressed={!!selected} onClick={() => setSelected(selected ? null : [])}>{selected ? 'Done selecting' : 'Select several'}</button>
        <input ref={add} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { void addFiles([...(e.target.files ?? [])]); e.target.value = ''; }} />
        <button type="button" className="a-main" disabled={busy} onClick={() => add.current?.click()}>{busy ? 'Reading photographs' : 'Add photographs'}</button>
      </div>
      <p className="mt-1 text-stone">Click one to edit it, drag one to move it, or drop new files anywhere here.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <input type="search" className="a-input max-w-xs" aria-label="Search photographs" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="a-input !w-auto" aria-label="Show" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All {photos.length}</option>{unfinished.size > 0 && <option value="!">Needs details ({unfinished.size})</option>}{content.categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}<option value="-">Hidden from the gallery</option></select>
      </div>
      {selected && (
        <div className="sticky top-16 z-10 mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 bg-forest px-4 py-2.5 text-bone" role="region" aria-label="Change selected photographs">
          <p className="min-w-24">{selected.length ? `${selected.length} selected` : 'Click photographs'}</p>
          {selected.length === 0 ? <button type="button" className="a-link hover:!text-lichen" onClick={() => setSelected(shown.map(({ p }) => p.id))}>Select all {shown.length}</button> : (
            <>
              <Bulk label="Set the place" options={placeOptions(content)} apply={(v) => bulk((p) => ({ ...p, location: v }))} />
              <Bulk label="Add a category" options={categoryOptions(content)} apply={(v) => bulk((p) => ({ ...p, categories: [...new Set([...p.categories, v])] }))} />
              <Bulk label="Remove a category" options={categoryOptions(content)} apply={(v) => bulk((p) => ({ ...p, categories: p.categories.filter((c) => c !== v) }))} />
              <Bulk label="Set the species room" options={speciesOptions(content)} apply={(v) => bulk((p) => ({ ...p, species: v }))} />
              <Bulk label="Show or hide" options={[{ value: 'show', label: 'Show in the gallery' }, { value: 'hide', label: 'Hide from the gallery' }]} apply={(v) => bulk(({ unlisted: _, ...p }) => (v === 'hide' ? { ...p, unlisted: true } : p))} />
              <button type="button" className="a-link hover:!text-lichen" onClick={removeSelected}>Delete</button>
            </>
          )}
        </div>
      )}
      {notes.map((e) => <p key={e} role="alert" className="mt-3 text-[#a3321a]">{e}</p>)}
      <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(min(10rem,44%),1fr))] gap-x-4 gap-y-5">
        {shown.map(({ p, i }) => {
          const on = selected ? selected.includes(p.id) : open === i;
          return (
            <li key={p.id} draggable={!selected} onDragStart={(e) => { drag.current = i; e.dataTransfer.effectAllowed = 'move'; }} onDragOver={(e) => drag.current !== null && e.preventDefault()} onDragEnd={() => { drag.current = null; }}
              onDrop={(e) => { const from = drag.current; if (from === null) return; e.preventDefault(); drag.current = null; const n = [...photos]; n.splice(i, 0, ...n.splice(from, 1)); onChange(n); }}>
              <button type="button" aria-pressed={on} onClick={() => (selected ? setSelected(on ? selected.filter((x) => x !== p.id) : [...selected, p.id]) : onOpen(i))} className="block w-full text-left">
                <Thumb id={p.id} className={`aspect-[4/3] w-full ${p.unlisted ? 'opacity-50' : ''} ${on ? 'outline-4 outline-clay' : ''}`} /><span className="mt-2 block truncate font-medium">{p.title || 'Untitled'}</span>
                <span className={`block truncate text-sm ${unfinished.has(i) ? 'text-[#a3321a]' : 'text-stone'}`}>{unfinished.has(i) ? 'Needs details' : `${p.subject}${p.unlisted ? ', hidden' : ''}`}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {!shown.length && <p className="py-16 text-center text-stone">{photos.length ? 'No photograph matches.' : 'No photographs yet. Add the first one.'}</p>}
    </div>
  );
}

export function PhotoForm({ photo, set, content, onUpload, onDelete, at, count, onMove }: { photo: Photo; set: (p: Photo) => void; content: Content; onUpload: (name: string, u: Upload) => void; onDelete: () => void; at: number; count: number; onMove: (to: number) => void }) {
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
    <div onDragOver={(e) => e.dataTransfer.types.includes('Files') && e.preventDefault()} onDrop={(e) => { if (e.dataTransfer.files[0]) { e.preventDefault(); e.stopPropagation(); void replace(e.dataTransfer.files[0]); } }}>
      <div className="relative mx-auto w-fit cursor-crosshair" onPointerDown={point}>
        <img src={thumb(photo)} alt="" draggable={false} className="max-h-[36vh] max-w-full select-none bg-ink/10" />
        <span aria-hidden className="pointer-events-none absolute -ml-3 -mt-3 size-6 rounded-full border-2 border-white bg-black/30" style={{ left: `${x}%`, top: `${y}%` }} />
      </div>
      <p className="mt-2 text-sm text-stone">Click the part that must stay in view when the photograph is cropped.</p>
      <input ref={file} type="file" accept={ACCEPT} hidden onChange={(e) => { void replace(e.target.files?.[0]); e.target.value = ''; }} />
      <button type="button" className="a-main mt-2 w-full" onClick={() => file.current?.click()}>Replace image</button>
      {error && <p role="alert" className="mt-2 text-[#a3321a]">{error}</p>}
      <div className="mt-5"><Form fields={photoFields} value={photo} onChange={set} /></div>
      <details className="mt-5 border-t border-ink/15 pt-2"><summary className="min-h-11 cursor-pointer py-2 font-medium">More details</summary><div className="pt-2"><Form fields={photoMore} value={photo} onChange={set} /></div></details>
      <div className="mt-3 flex items-center justify-between border-t border-ink/15 pt-2"><Delete what={photo.title} uses={usedBy(content, 'photo', photo.id)} onDelete={onDelete} /><span className="flex items-center gap-1 text-sm text-stone">Number {at + 1} in the gallery<Order at={at} count={count} what="photograph" onMove={onMove} /></span></div>
      {photo.credit && <p className="mt-2 text-sm text-stone">Sample photograph by {photo.credit.name}. The credit goes away when you replace the image.</p>}
    </div>
  );
}
