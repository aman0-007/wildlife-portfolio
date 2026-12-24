import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Content, Photo, StoryBlock } from '@/data/types';
import { ArrowDown, ArrowUp, Close } from '@/components/Icons';
import type { Field } from './schema';

type Obj = Record<string, any>;
interface AdminContext {
  content: Content;
  thumb: (p: Photo) => string;
  /** Adds uploaded files to the library and gives back their ids. */
  addPhotos: (files: File[]) => Promise<{ ids: string[]; errors: string[] }>;
  /** Opens a form for a new entry, with a way back. */
  create: (list: 'locations' | 'species') => void;
}
export const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif';
export const Admin = createContext<AdminContext>(null!);
export const useAdmin = () => useContext(Admin);

export function Thumb({ id, className = '' }: { id?: string; className?: string }) {
  const { content, thumb } = useAdmin();
  const p = content.photos.find((x) => x.id === id);
  return p ? <img src={thumb(p)} alt="" loading="lazy" className={`bg-ink/10 object-cover ${className}`} style={{ objectPosition: p.focus }} /> : <span className={`block bg-ink/10 ${className}`} />;
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto max-h-[88vh] w-[calc(100vw-2rem)] overflow-y-auto bg-white p-0 text-ink backdrop:bg-black/60 ${wide ? 'max-w-5xl' : 'max-w-lg'}`}>
      <div className="sticky top-0 z-10 flex items-center justify-between bg-white px-5 py-2"><h2 className="text-2xl">{title}</h2><button type="button" aria-label="Close" onClick={onClose} className="-mr-2 grid size-11 place-items-center"><Close /></button></div>
      <div className="px-5 pb-6">{children}</div>
    </dialog>
  );
}

export function PhotoPicker({ chosen, many, onDone, onClose }: { chosen: string[]; many?: boolean; onDone: (ids: string[]) => void; onClose: () => void }) {
  const { content, addPhotos } = useAdmin();
  const file = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');
  async function upload(files: File[]) {
    if (!files.length) return;
    setNote('Reading');
    const { ids, errors } = await addPhotos(files);
    setNote(errors.join(' '));
    if (ids.length) { if (many) setPicked((p) => [...p, ...ids]); else onDone([ids[0]]); }
  }
  const [picked, setPicked] = useState(chosen.filter(Boolean));
  const [q, setQ] = useState('');
  const shown = content.photos.filter((p) => `${p.title} ${p.subject}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Dialog title={many ? 'Choose photographs' : 'Choose a photograph'} onClose={onClose} wide>
      <div className="flex flex-wrap gap-3 pb-4"><input className="a-input max-w-xs" type="search" placeholder="Search" aria-label="Search photographs" value={q} onChange={(e) => setQ(e.target.value)} />
        <input ref={file} type="file" hidden multiple={many} accept={ACCEPT} onChange={(e) => { void upload([...(e.target.files ?? [])]); e.target.value = ''; }} />
        <button type="button" className="a-link" onClick={() => file.current?.click()}>Upload {many ? 'new ones' : 'a new one'}</button>
        {many && <button type="button" className="a-main ml-auto" onClick={() => onDone(picked)}>Use {picked.length} photographs</button>}</div>
      {note && <p role="status" className="pb-3">{note}</p>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
        {shown.map((p) => {
          const at = picked.indexOf(p.id);
          return <li key={p.id}><button type="button" aria-pressed={at >= 0} className="relative block w-full text-left text-sm" onClick={() => (many ? setPicked(at >= 0 ? picked.filter((x) => x !== p.id) : [...picked, p.id]) : onDone([p.id]))}>
            <Thumb id={p.id} className={`aspect-[4/3] w-full ${at >= 0 ? 'outline-4 outline-clay' : ''}`} />{many && at >= 0 && <span className="absolute left-0 top-0 grid size-7 place-items-center bg-clay text-white">{at + 1}</span>}<span className="mt-1 block truncate">{p.title}</span></button></li>;
        })}
      </ul>
      {!shown.length && <p className="py-10 text-center text-stone">No photograph matches “{q}”.</p>}
    </Dialog>
  );
}

function move<T>(list: T[], from: number, to: number) { const next = [...list]; next.splice(to, 0, ...next.splice(from, 1)); return next; }

export function Order({ at, count, what, onMove, onRemove }: { at: number; count: number; what: string; onMove: (to: number) => void; onRemove?: () => void }) {
  return (
    <span className="flex shrink-0">
      <button type="button" className="a-icon" aria-label={`Move ${what} up`} disabled={at === 0} onClick={() => onMove(at - 1)}><ArrowUp /></button>
      <button type="button" className="a-icon" aria-label={`Move ${what} down`} disabled={at === count - 1} onClick={() => onMove(at + 1)}><ArrowDown /></button>
      {onRemove && <button type="button" className="a-icon" aria-label={`Remove ${what}`} onClick={onRemove}><Close /></button>}
    </span>
  );
}

function Label({ id, field, children }: { id?: string; field: Pick<Field, 'label' | 'help'>; children: ReactNode }) {
  return (
    <div>
      {field.label && (id ? <label htmlFor={id} className="block font-medium">{field.label}</label> : <p className="font-medium">{field.label}</p>)}
      {field.help && <p className="text-sm text-stone">{field.help}</p>}
      <div className={field.label ? 'mt-1.5' : ''}>{children}</div>
    </div>
  );
}

/** Keeps half-typed numbers such as “-” or “12.” while they are typed. */
function NumberInput({ id, value, onChange, label }: { id?: string; value: number; onChange: (v: number) => void; label?: string }) {
  const [text, setText] = useState(String(value ?? ''));
  useEffect(() => { setText((t) => (Number(t) === value && t.trim() ? t : Number.isFinite(value) ? String(value) : t)); }, [value]);
  return <input id={id} aria-label={label} className="a-input max-w-[10rem]" inputMode="decimal" value={text} onChange={(e) => { setText(e.target.value); const n = Number(e.target.value.replace(',', '.')); onChange(e.target.value.trim() && Number.isFinite(n) ? n : NaN); }} />;
}

function PhotoField({ value, onChange, optional }: { value?: string; onChange: (v: string | undefined) => void; optional?: boolean }) {
  const { content } = useAdmin();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-4">
      <Thumb id={value} className="aspect-[4/3] w-32" />
      <div><p>{content.photos.find((p) => p.id === value)?.title ?? 'None chosen'}</p>
        <button type="button" className="a-link" onClick={() => setOpen(true)}>Choose</button>{optional && value && <button type="button" className="a-link ml-5" onClick={() => onChange(undefined)}>Remove</button>}</div>
      {open && <PhotoPicker chosen={[value ?? '']} onClose={() => setOpen(false)} onDone={([v]) => { onChange(v); setOpen(false); }} />}
    </div>
  );
}

function PhotosField({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ul className="flex flex-wrap gap-3">
        {value.map((id, i) => <li key={id} className="w-36"><Thumb id={id} className="aspect-[4/3] w-full" /><span className="flex justify-between"><button type="button" className="a-icon rotate-[-90deg]" aria-label="Move earlier" disabled={!i} onClick={() => onChange(move(value, i, i - 1))}><ArrowUp /></button><button type="button" className="a-icon rotate-[-90deg]" aria-label="Move later" disabled={i === value.length - 1} onClick={() => onChange(move(value, i, i + 1))}><ArrowDown /></button><button type="button" className="a-icon" aria-label="Take out" onClick={() => onChange(value.filter((x) => x !== id))}><Close /></button></span></li>)}
      </ul>
      <button type="button" className="a-link" onClick={() => setOpen(true)}>Choose photographs</button>
      {open && <PhotoPicker many chosen={value} onClose={() => setOpen(false)} onDone={(v) => { onChange(v); setOpen(false); }} />}
    </>
  );
}

const Paragraphs = ({ id, label, value, onChange }: { id?: string; label?: string; value: string[]; onChange: (v: string[]) => void }) => (
  <><textarea id={id} aria-label={label} className="a-input" rows={Math.min(16, Math.max(4, value.join('\n\n').length / 75 + value.length * 1.5))} value={value.join('\n\n')} onChange={(e) => onChange(e.target.value.split(/\n{2,}/))} onBlur={() => onChange(value.map((p) => p.trim()).filter(Boolean))} /><p className="text-sm text-stone">Leave an empty line between paragraphs.</p></>
);

const BLOCKS: { type: StoryBlock['type']; label: string; blank: () => StoryBlock }[] = [
  { type: 'text', label: 'Text', blank: () => ({ type: 'text', body: [''] }) },
  { type: 'full', label: 'Full-width photograph', blank: () => ({ type: 'full', photo: '' }) },
  { type: 'pair', label: 'Two photographs', blank: () => ({ type: 'pair', photos: ['', ''] }) },
  { type: 'aside', label: 'Photograph with text beside it', blank: () => ({ type: 'aside', photo: '', body: [''] }) },
  { type: 'quote', label: 'Large quote', blank: () => ({ type: 'quote', body: '' }) },
];

function Blocks({ value, onChange }: { value: StoryBlock[]; onChange: (v: StoryBlock[]) => void }) {
  const set = (i: number, patch: object) => onChange(value.map((b, n) => (n === i ? ({ ...b, ...patch } as StoryBlock) : b)));
  return (
    <>
      <ol className="space-y-4">
        {value.map((b, i) => (
          <li key={i} className="border border-ink/20 p-4">
            <div className="mb-2 flex items-center justify-between"><p className="text-stone">{BLOCKS.find((x) => x.type === b.type)?.label}</p><Order at={i} count={value.length} what={`part ${i + 1}`} onMove={(to) => onChange(move(value, i, to))} onRemove={() => onChange(value.filter((_, n) => n !== i))} /></div>
            <div className="space-y-3">
              {b.type === 'text' && <input className="a-input" aria-label="Heading" placeholder="Heading (optional)" value={b.heading ?? ''} onChange={(e) => set(i, { heading: e.target.value || undefined })} />}
              {(b.type === 'full' || b.type === 'aside') && <PhotoField value={b.photo} onChange={(v) => set(i, { photo: v ?? '' })} />}
              {b.type === 'pair' && [0, 1].map((n) => <PhotoField key={n} value={b.photos[n]} onChange={(v) => set(i, { photos: b.photos.map((x, k) => (k === n ? v ?? '' : x)) })} />)}
              {(b.type === 'text' || b.type === 'aside') && <Paragraphs label="Text" value={b.body} onChange={(body) => set(i, { body })} />}
              {b.type === 'quote' && <textarea className="a-input" aria-label="Quote" rows={2} value={b.body} onChange={(e) => set(i, { body: e.target.value })} />}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-stone">Add a part</p>
      <div className="flex flex-wrap gap-x-6">{BLOCKS.map((b) => <button key={b.type} type="button" className="a-link" onClick={() => onChange([...value, b.blank()])}>{b.label}</button>)}</div>
    </>
  );
}

function Input({ field, value, onChange, path }: { field: Field; path: string; value: any; onChange: (v: any) => void }) {
  const { content, create } = useAdmin();
  const id = useId();
  const optional = (v: string) => onChange(v || undefined);
  switch (field.type) {
    case 'group': return <Label field={field}><Form fields={field.fields} value={value} onChange={onChange} path={`${path}.`} /></Label>;
    case 'text': return <Label id={id} field={field}><input id={id} className="a-input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></Label>;
    case 'optionalText': return <Label id={id} field={field}><input id={id} className="a-input" value={value ?? ''} onChange={(e) => optional(e.target.value)} /></Label>;
    case 'area': return <Label id={id} field={field}><textarea id={id} className="a-input" rows={3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></Label>;
    case 'paragraphs': return <Label id={id} field={field}><Paragraphs id={id} value={value} onChange={onChange} /></Label>;
    case 'number': return <Label id={id} field={field}><NumberInput id={id} value={value} onChange={onChange} /></Label>;
    case 'color': return <Label id={id} field={field}><span className="flex gap-3"><input type="color" aria-label={`${field.label}, picker`} className="h-11 w-16" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value)} /><input id={id} className="a-input max-w-[8rem]" value={value} onChange={(e) => onChange(e.target.value)} /></span></Label>;
    case 'date': return <Label id={id} field={field}><input id={id} type="date" className="a-input max-w-[12rem]" value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></Label>;
    case 'toggle': return <div><label className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" className="size-5 accent-clay" checked={!!value} onChange={(e) => onChange(field.key === 'unlisted' ? e.target.checked || undefined : e.target.checked)} />{field.label}</label>{field.help && <p className="text-sm text-stone">{field.help}</p>}</div>;
    case 'select': return <Label id={id} field={field}><select id={id} className="a-input" value={value ?? ''} onChange={(e) => (field.none ? optional(e.target.value) : onChange(e.target.value))}>{(field.none || !value) && <option value="">{field.none ?? 'Choose one'}</option>}{field.options(content).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>{field.adds && <button type="button" className="a-link" onClick={() => create(field.adds!)}>Add a new {field.adds === 'species' ? 'room' : 'place'}</button>}</Label>;
    case 'checks': return <Label field={field}><div className="flex flex-wrap gap-x-6">{field.options(content).map((o) => <label key={o.value} className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-clay" checked={value.includes(o.value)} onChange={(e) => onChange(e.target.checked ? [...value, o.value] : value.filter((x: string) => x !== o.value))} />{o.label}</label>)}</div></Label>;
    case 'photo': case 'optionalPhoto': return <Label field={field}><PhotoField optional={field.type === 'optionalPhoto'} value={value} onChange={onChange} /></Label>;
    case 'photos': return <Label field={field}><PhotosField value={value} onChange={onChange} /></Label>;
    case 'blocks': return <Label field={field}><Blocks value={value} onChange={onChange} /></Label>;
    case 'hours': return (
      <Label field={{ label: field.label, help: 'On a 24-hour clock.' }}>
        {(value as [number, number][]).map((pair, i) => <div key={i} className="mb-2 flex items-center gap-3">{[0, 1].map((n) => <span key={n} className="flex items-center gap-3">{n === 1 && 'to'}<NumberInput label={n ? 'Until' : 'From'} value={pair[n]} onChange={(v) => onChange(value.map((p: number[], k: number) => (k === i ? p.map((x, m) => (m === n ? Math.min(24, Math.max(0, v || 0)) : x)) : p)))} /></span>)}<button type="button" className="a-icon" aria-label="Remove these hours" onClick={() => onChange(value.filter((_: unknown, k: number) => k !== i))}><Close /></button></div>)}
        <button type="button" className="a-link" onClick={() => onChange([...value, [18, 21]])}>Add hours</button>
      </Label>);
    case 'list': {
      const list: Obj[] = field.rows ? field.rows.map((_, i) => value[i] ?? field.blank(content)) : value;
      return (
      <Label field={field}>
        <ul className="space-y-3">{list.map((item, i) => (
          <li key={i} data-path={`${path}.${i}`} className="flex scroll-mt-16 items-start gap-3 border-t border-ink/15 pt-3">
            <div className="grid min-w-0 flex-1 gap-3">{field.rows && <h3 className="text-xl">{field.rows[i]}</h3>}<Form fields={field.fields} value={item} onChange={(v) => onChange(list.map((x, k) => (k === i ? v : x)))} bare /></div>
            {!field.rows && <Order at={i} count={list.length} what={`${field.item} ${i + 1}`} onMove={(to) => onChange(move(list, i, to))} onRemove={() => onChange(list.filter((_, k) => k !== i))} />}
          </li>))}</ul>
        {!field.rows && <button type="button" className="a-link" onClick={() => onChange([...list, field.blank(content)])}>Add {field.item}</button>}
      </Label>);
    }
  }
}

export function Form({ fields, value, onChange, bare, path = '' }: { fields: Field[]; value: Obj; onChange: (v: any) => void; bare?: boolean; path?: string }) {
  const inputs = fields.map((f) => (
    <div key={f.key} data-path={path + f.key} className="scroll-mt-20">
      <Input field={f} path={path + f.key} value={value[f.key]} onChange={(v) => { const next = { ...value, [f.key]: v }; if (v === undefined) delete next[f.key]; onChange(next); }} />
    </div>
  ));
  return bare ? <>{inputs}</> : <div className="space-y-5">{inputs}</div>;
}
