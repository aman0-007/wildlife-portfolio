import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router';
import { species } from '@/data/species';
import { ActiveHours } from '@/components/ActiveHours';
import { ArrowRight } from '@/components/Icons';
import { PhotoFrame } from '@/components/PhotoFrame';
import { PhotoStrip } from '@/components/PhotoStrip';
import { edit } from '@/lib/preview';
import { findPhoto, photosOf } from '@/lib/content';

export function Wild() {
  const [slug, setSlug] = useState(species[0].slug);
  const now = species.find((s) => s.slug === slug) ?? species[0];
  const cover = findPhoto(now.cover)!;
  const collection = photosOf(slug);

  return (
    <motion.section id="wild" tabIndex={-1} data-tone="dark" data-over aria-labelledby="wild-title" initial={false}
      animate={{ backgroundColor: now.ground }} transition={{ duration: 1 }} className="relative overflow-hidden text-bone outline-none">
      <h2 id="wild-title" className="sr-only">Explore the wild</h2>
      <div className="relative h-[72svh] lg:absolute lg:right-0 lg:top-0 lg:h-[72%] lg:w-[74%]">
        <AnimatePresence initial={false}>
          <motion.div key={slug} className="absolute inset-0" initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1, ease: [0.22, 0.8, 0.24, 1] }}>
            <PhotoFrame photo={cover} sizes="(min-width: 1024px) 72vw, 100vw" ratio={null} className="h-full" />
          </motion.div>
        </AnimatePresence>
        <motion.div aria-hidden className="absolute inset-0" initial={false} animate={{ color: now.ground }} transition={{ duration: 1 }}>
          <span {...edit('species', now.slug)} className="absolute inset-0 bg-[linear-gradient(to_top,currentColor,transparent_45%)] lg:bg-[linear-gradient(to_right,currentColor,transparent_30%),linear-gradient(to_top,currentColor_3%,transparent_42%)]" />
        </motion.div>
      </div>

      <div {...edit('species', now.slug)} className="gutter relative -mt-28 pb-16 lg:mt-0 lg:grid lg:min-h-[max(100svh,860px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-end lg:gap-16 lg:pb-8 lg:pt-28">
        <ul className="scroller -mx-5 flex gap-7 px-5 lg:mx-0 lg:block lg:self-center lg:px-0" aria-label="Species">
          {species.map((s) => (
            <li key={s.slug}>
              <button type="button" aria-pressed={s.slug === slug} onClick={() => setSlug(s.slug)} onFocus={() => setSlug(s.slug)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setSlug(s.slug)}
                className={`group flex min-h-11 items-baseline gap-4 font-display text-[2rem] leading-[1.18] transition-[opacity,translate] duration-500 lg:text-[clamp(2.2rem,1rem+2.7vw,3.7rem)] ${s.slug === slug ? 'lg:translate-x-5' : 'opacity-60 hover:opacity-100'}`}
                style={{ color: s.slug === slug ? s.accent : undefined }}>
                {s.name}
              </button>
            </li>
          ))}
        </ul>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={slug} className="mt-6 lg:mt-0" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            <div className="grid gap-x-10 gap-y-5 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] sm:items-end">
              <div {...edit('species', now.slug)}>
                <p className="font-display text-xl"><i>{now.latin}</i></p>
                <p className="mt-2 max-w-[44ch]">{now.note}</p>
                <Link to={`/species/${slug}`} className="link mt-2">Enter this room <ArrowRight /></Link>
              </div>
              <div className="text-[0.95rem]">
                <p className="mb-2">Most active: {now.activeLabel}</p>
                <ActiveHours species={now} />
              </div>
            </div>
            <PhotoStrip photos={collection} height="clamp(7.5rem, 14vh, 10rem)" label={`${now.name} photographs`} className="mt-5" />
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.section>
  );
}
