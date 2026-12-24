import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { findPhotos } from '@/lib/content';
import { useExhibition } from './Exhibition';
import { ArrowRight, Close } from './Icons';
import { PhotoFrame } from './PhotoFrame';

/** Photographs a visitor has set aside, kept in their browser, to ask about in one message. */
export function Shortlist() {
  const { shortlist, toggleShort, open, goTo, setEnquiry } = useExhibition();
  const [shown, setShown] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const photos = findPhotos(shortlist);

  useEffect(() => {
    if (!shown) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setShown(false); toggle.current?.focus(); } };
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setShown(false); };
    addEventListener('keydown', key); addEventListener('pointerdown', away);
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', away); };
  }, [shown]);

  if (!photos.length) return null;
  return (
    <div ref={wrap} className="relative">
      <button ref={toggle} type="button" aria-expanded={shown} onClick={() => setShown(!shown)} className="flex min-h-11 items-center gap-2 text-[0.95rem]">
        Shortlist <motion.span key={photos.length} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="grid h-6 min-w-6 place-items-center rounded-full bg-lichen px-1.5 text-sm font-medium text-ink">{photos.length}</motion.span>
      </button>
      <AnimatePresence>
        {shown && (
          <motion.div role="region" aria-label="Your shortlist" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}
            className="fixed inset-x-3 top-16 bg-forest p-5 text-bone sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:w-[23rem]">
            <ul className="max-h-[50vh] space-y-3 overflow-y-auto" data-lenis-prevent>
              {photos.map((p, i) => (
                <li key={p.id} className="flex items-center gap-4">
                  <button type="button" className="flex min-w-0 flex-1 items-center gap-4 text-left hover:text-lichen" onClick={() => { setShown(false); open(photos, i); }}>
                    <PhotoFrame photo={p} sizes="6rem" ratio={1.33} decorative className="w-20 shrink-0" /><span className="truncate font-display text-xl">{p.title}</span>
                  </button>
                  <button type="button" aria-label={`Take ${p.title} off the shortlist`} onClick={() => toggleShort(p.id)} className="grid size-11 shrink-0 place-items-center hover:text-lichen"><Close /></button>
                </li>
              ))}
            </ul>
            <button type="button" className="link mt-3" onClick={() => { setShown(false); setEnquiry({ photos: photos.map((p) => p.id) }); goTo('contact'); }}>Ask about {photos.length > 1 ? 'these photographs' : 'this photograph'} <ArrowRight /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
