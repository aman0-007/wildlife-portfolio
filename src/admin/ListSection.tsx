import { isDate, span, today } from '@/lib/dates';
import type { Content, Trip } from '@/data/types';
import { usedBy } from '@/lib/validate';
import { freeId } from './draft';
import { Form, Order, Thumb, useAdmin } from './Fields';
import { Delete } from './PhotosSection';
import { lists, type Field, type ListName } from './schema';

type Obj = Record<string, any>;
const KIND: Partial<Record<ListName, 'species' | 'location' | 'category'>> = { species: 'species', locations: 'location', categories: 'category' };

/** Stories, species, places, achievements and categories. */
export function ListSection({ name, items, onChange, open, onOpen, onAdd }: { name: ListName; items: Obj[]; onChange: (v: Obj[]) => void; open?: number; onOpen: (i: number) => void; onAdd: () => void }) {
  const def = lists[name];
  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="t-md">{def.title}</h1><button type="button" className="a-main" onClick={onAdd}>Add {def.item}</button></div>
      <ul className="mt-5">
        {items.map((x, i) => (
          <li key={def.id ? x[def.id] : i} className={`flex items-center gap-4 border-t border-ink/15 last:border-b ${open === i ? 'text-clay' : ''}`}>
            <button type="button" aria-pressed={open === i} className="flex min-w-0 flex-1 items-center gap-4 py-2.5 text-left hover:text-clay" onClick={() => onOpen(i)}>
              {def.photo && <Thumb id={x[def.photo]} className="aspect-[4/3] w-20 shrink-0" />}<span className="min-w-0"><span className="block truncate font-display text-xl">{x[def.name] || 'Unnamed'}</span>{(x.year || x.country || x.date || x.from) && <span className="text-sm text-stone">{x.from ? (isDate(x.from) && isDate(x.to) ? `${span(x as Trip)}${x.to < today() ? ', over' : ''}` : 'Needs dates') : (x.year ?? x.country ?? x.date)}</span>}</span>
            </button>
            <Order at={i} count={items.length} what={x[def.name]} onMove={(to) => { const n = [...items]; n.splice(to, 0, ...n.splice(i, 1)); onChange(n); }} />
          </li>
        ))}
      </ul>
      {!items.length && <p className="py-12 text-stone">Nothing here, so the website leaves this section out.</p>}
    </div>
  );
}

export function newEntry(name: ListName, content: Content): Obj {
  const def = lists[name];
  const blank: Obj = def.blank(content);
  if (def.id) blank[def.id] = freeId(`new ${def.item}`, (content[name] as Obj[]).map((x) => x[def.id]));
  return blank;
}

export function EntryForm({ name, items, at, onChange, onDelete, published }: { name: ListName; items: Obj[]; at: number; onChange: (v: Obj[]) => void; onDelete: () => void; published: Content }) {
  const { content } = useAdmin();
  const def = lists[name], entry = items[at], kind = KIND[name];
  const uses = kind ? usedBy(content, kind, entry[def.id]) : [];
  const isNew = def.id && !(published[name] as Obj[]).some((x) => x[def.id] === entry[def.id]);
  const set = (v: Obj) => {
    // Until it is published for the first time, an entry's address follows its name
    const next = isNew && !uses.length && v[def.name] !== entry[def.name] ? { ...v, [def.id]: freeId(v[def.name], items.filter((_, i) => i !== at).map((x) => x[def.id])) } : v;
    onChange(items.map((x, i) => (i === at ? next : x)));
  };
  return (
    <>
      <Form fields={def.fields as Field[]} value={entry} onChange={set} />
      <div className="mt-5 border-t border-ink/15 pt-2"><Delete what={entry[def.name] || `this ${def.item}`} uses={uses} onDelete={onDelete} /></div>
    </>
  );
}
