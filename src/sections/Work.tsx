import { useMemo, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { categories } from '@/data/categories';
import { site } from '@/data/site';
import { Masonry } from '@/components/Masonry';
import { Lines } from '@/components/Reveal';
import { Empty } from '@/components/States';
import { draftVersion, edit, watchDraft } from '@/lib/preview';
import { gallery } from '@/lib/content';

const PAGE = 16;
/** Phones start with fewer: there the photographs hang one below the other. */
const first = () => (matchMedia('(max-width: 639px)').matches ? 8 : PAGE);

export function Work() {
  const [filter, setFilter] = useState<string>('all');
  const [limit, setLimit] = useState(first);
  const draft = useSyncExternalStore(watchDraft, draftVersion);
  const matching = useMemo(() => gallery.filter((p) => filter === 'all' || p.categories.includes(filter)), [filter, draft]);
  const shown = useMemo(() => matching.slice(0, limit), [matching, limit]);
  const options = [{ id: 'all', label: 'All', line: site.headings.workLine }, ...categories];
  const current = options.find((o) => o.id === filter) ?? options[0];

  return (
    <section id="work" tabIndex={-1} data-tone="bone" aria-labelledby="work-title" className="gutter bg-bone pb-24 pt-24 text-ink outline-none sm:pb-36 sm:pt-32">
      <div className="grid items-end gap-x-16 gap-y-8 pb-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:pb-14">
        <h2 id="work-title" className="t-lg max-w-[12ch]" {...edit('site', 'headings.work')}><Lines onScroll lines={[site.headings.work]} /></h2>
        <div className="min-w-0 lg:justify-self-end">
          <div role="group" aria-label="Filter photographs by category" className="scroller -mx-5 flex gap-6 px-5 sm:mx-0 sm:flex-wrap sm:gap-x-8 sm:px-0">
            {options.map((o) => (
              <button key={o.id} type="button" aria-pressed={filter === o.id} onClick={() => { setFilter(o.id); setLimit(first()); }}
                className={`relative min-h-11 transition-colors ${filter === o.id ? 'text-ink' : 'text-stone hover:text-ink'}`}>
                {o.label}
                {filter === o.id && <motion.span layoutId="filter-mark" className="absolute inset-x-0 bottom-1.5 h-[2px] bg-clay" transition={{ duration: 0.6, ease: [0.22, 0.8, 0.24, 1] }} />}
              </button>
            ))}
          </div>
          <p className="mt-2 text-stone lg:text-right" aria-live="polite" {...(filter === 'all' ? edit('site', 'headings.workLine') : edit('categories', filter))}>{current.line}</p>
        </div>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={filter} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
          {shown.length ? <Masonry photos={shown} /> : (
            <Empty action={<button type="button" className="link mt-4" onClick={() => setFilter('all')}>Show all photographs</button>}>Nothing hangs in this room yet.</Empty>
          )}
        </motion.div>
      </AnimatePresence>
      {matching.length > shown.length && (
        <div className="mt-14 text-center">
          <button type="button" className="link text-lg" onClick={() => setLimit(limit + PAGE)}>Hang {Math.min(PAGE, matching.length - shown.length)} more photographs</button>
        </div>
      )}
    </section>
  );
}
