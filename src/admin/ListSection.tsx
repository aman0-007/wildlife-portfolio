import type { Content } from '@/data/types';
import { usedBy } from '@/lib/validate';
import { ArrowLeft } from '@/components/Icons';
import { freeId } from './draft';
import { Form, Order, Thumb, useAdmin } from './Fields';
import { Delete } from './PhotosSection';
import { lists, type Field, type ListName } from './schema';

type Obj = Record<string, any>;
const KIND: Partial<Record<ListName, 'species' | 'location' | 'category'>> = { species: 'species', locations: 'location', categories: 'category' };

/** Stories, species, locations, achievements and categories: a list, and a form for the open entry. */
export function ListSection({ name, items, onChange, open, setOpen, published }: { name: ListName; items: Obj[]; onChange: (v: Obj[]) => void; open: number | null; setOpen: (i: number | null) => void; published: Content }) {
  const { content } = useAdmin();
  const def = lists[name];
  const entry = open === null ? undefined : items[open];

  if (entry && open !== null) {
    const kind = KIND[name];
    const isNew = def.id && !(published[name] as Obj[]).some((x) => x[def.id] === entry[def.id]);
    const set = (v: Obj) => {
      // Until it is published for the first time, an entry's address follows its name
      const uses = kind ? usedBy(content, kind, entry[def.id]) : [];
      const next = isNew && !uses.length && v[def.name] !== entry[def.name] ? { ...v, [def.id]: freeId(v[def.name], items.filter((_, i) => i !== open).map((x) => x[def.id])) } : v;
      onChange(items.map((x, i) => (i === open ? next : x)));
    };
    return (
      <div className="max-w-3xl">
        <div className="flex items-center justify-between"><button type="button" className="flex min-h-11 items-center gap-3 hover:text-clay" onClick={() => setOpen(null)}><ArrowLeft /> {def.title}</button>
          <Delete what={entry[def.name] || `this ${def.item}`} uses={kind ? usedBy(content, kind, entry[def.id]) : []} onDelete={() => { setOpen(null); onChange(items.filter((_, i) => i !== open)); }} /></div>
        <h1 className="t-md mb-6 mt-2">{entry[def.name] || `New ${def.item}`}</h1>
        <Form key={open} fields={def.fields as Field[]} value={entry} onChange={set} />
      </div>
    );
  }
  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="t-md">{def.title}</h1>
        <button type="button" className="a-main" onClick={() => { const blank: Obj = def.blank(content); if (def.id) blank[def.id] = freeId(`new ${def.item}`, items.map((x) => x[def.id])); onChange([...items, blank]); setOpen(items.length); }}>Add {def.item}</button></div>
      <ul className="mt-5">
        {items.map((x, i) => (
          <li key={def.id ? x[def.id] : i} className="flex items-center gap-4 border-t border-ink/15 last:border-b">
            <button type="button" className="flex min-w-0 flex-1 items-center gap-4 py-2.5 text-left hover:text-clay" onClick={() => setOpen(i)}>
              {def.photo && <Thumb id={x[def.photo]} className="aspect-[4/3] w-20 shrink-0" />}<span className="min-w-0"><span className="block truncate font-display text-xl">{x[def.name] || 'Unnamed'}</span>{(x.year || x.country || x.date) && <span className="text-sm text-stone">{x.year ?? x.country ?? x.date}</span>}</span>
            </button>
            <Order at={i} count={items.length} what={x[def.name]} onMove={(to) => { const n = [...items]; n.splice(to, 0, ...n.splice(i, 1)); onChange(n); }} />
          </li>
        ))}
      </ul>
      {!items.length && <p className="py-12 text-stone">Nothing here, so the website leaves this section out.</p>}
    </div>
  );
}
