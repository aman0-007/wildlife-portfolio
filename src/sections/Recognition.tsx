import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { achievements } from '@/data/achievements';
import { site } from '@/data/site';
import { PhotoFrame } from '@/components/PhotoFrame';
import { edit, editing } from '@/lib/preview';
import { findPhoto } from '@/lib/content';

export function Recognition() {
  const years = [...new Set(achievements.map((a) => a.year))].sort((a, b) => b - a);
  const [at, setAt] = useState(achievements.find((a) => a.photo)?.photo);
  const photo = at ? findPhoto(at) : undefined;
  return (
    <section id="recognition" tabIndex={-1} data-tone="bone" aria-labelledby="recognition-title" className="gutter bg-bone py-24 text-ink outline-none sm:py-36">
      <div className="grid gap-x-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div>
          <h2 id="recognition-title" className="t-md max-w-[12ch]" {...edit('site', 'headings.recognition')}>{site.headings.recognition}</h2>
          {site.showSampleCredits && <p className="mt-3 text-sm text-stone">Sample entries, to be replaced.</p>}
          <div aria-hidden className="sticky top-24 mt-10 hidden aspect-[4/5] w-full overflow-hidden lg:block">
            <AnimatePresence initial={false}>
              {photo && (
                <motion.div key={photo.id} className="absolute inset-0" initial={{ clipPath: 'inset(100% 0 0 0)' }} animate={{ clipPath: 'inset(0% 0 0 0)' }} exit={{ opacity: 0.99 }} transition={{ duration: 0.8, ease: [0.22, 0.8, 0.24, 1] }}>
                  <PhotoFrame photo={photo} sizes="30vw" ratio={null} className="h-full" decorative />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div className="mt-10 lg:mt-0">
          {years.map((year) => (
            <section key={year} className="grid grid-cols-[4rem_minmax(0,1fr)] border-t border-ink/25 py-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
              <h3 className="text-2xl leading-[1.5]">{year}</h3>
              <ul className="space-y-1">
                {achievements.filter((a) => a.year === year).map((a) => {
                  const body = (
                    <>
                      <span className="block font-display text-xl leading-snug transition-colors duration-300 sm:text-2xl">{a.title}</span>
                      <span className="text-[0.95rem] text-stone">{a.kind}, {a.by}</span>
                    </>
                  );
                  return (
                    <li key={a.title} {...edit('achievements', achievements.indexOf(a))} onPointerEnter={() => a.photo && setAt(a.photo)} onFocus={() => a.photo && setAt(a.photo)} className={`py-1.5 transition-opacity ${a.photo && a.photo === at ? 'lg:[&_.font-display]:text-clay' : ''}`}>
                      {a.url && !editing ? <a href={a.url} target="_blank" rel="noreferrer" className="block">{body}</a> : body}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
