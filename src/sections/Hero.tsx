import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { site } from '@/data/site';
import { useExhibition } from '@/components/Exhibition';
import { ArrowDown, Pause, Play } from '@/components/Icons';
import { PhotoFrame } from '@/components/PhotoFrame';
import { Lines } from '@/components/Reveal';
import { edit } from '@/lib/preview';
import { useMedia } from '@/hooks';
import { findPhotos, placeLabel, placeOf } from '@/lib/content';

const HOLD = 8;

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { goTo } = useExhibition();
  const frames = findPhotos(site.hero);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const running = playing && !reduced && frames.length > 1;
  const photo = frames[at] ?? frames[0];

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const drift = useTransform(scrollYProgress, [0, 1], ['0%', reduced ? '0%' : '26%']);
  const lift = useTransform(scrollYProgress, [0, 1], ['0%', reduced ? '0%' : '-40%']);
  const dim = useTransform(scrollYProgress, [0, 1], [0, 0.75]);

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setAt((at + 1) % frames.length), HOLD * 1000);
    return () => clearTimeout(t);
  }, [at, running, frames.length]);

  if (!photo) return null;
  return (
    <section ref={ref} id="top" tabIndex={-1} data-tone="dark" data-over aria-label="Introduction" className="relative h-svh min-h-[560px] overflow-hidden bg-char outline-none">
      <motion.div className="absolute inset-0" style={{ y: drift }}>
        <AnimatePresence initial={false}>
          <motion.div key={photo.id} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.8, ease: 'easeInOut' }}>
            <motion.div className="h-full" initial={{ scale: 1.09 }} animate={{ scale: 1 }} transition={{ duration: HOLD + 3, ease: [0.16, 0.6, 0.4, 1] }}>
              <PhotoFrame photo={photo} sizes="100vw" ratio={null} priority={at === 0} className="h-full" />
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <div className="absolute inset-0 bg-[linear-gradient(rgb(12_14_11/0.45),transparent_22%,transparent_38%,rgb(12_14_11/0.62)_68%,rgb(12_14_11/0.86))] sm:bg-[linear-gradient(rgb(12_14_11/0.45),transparent_22%,transparent_45%,rgb(12_14_11/0.82))]" />
      <motion.div className="absolute inset-0 bg-char" style={{ opacity: dim }} {...edit('site', 'hero')} />

      <motion.div style={{ y: lift }} className="gutter absolute inset-x-0 bottom-0 grid items-end gap-x-10 gap-y-7 pb-7 sm:pb-10 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <h1 className="t-xl" {...edit('site', 'name')}><Lines lines={[site.name]} delay={0.25} /></h1>
          <p className="prose-field mt-2 max-w-[30ch] sm:max-w-none" {...edit('site', 'tagline')}><Lines lines={[site.tagline]} delay={0.5} /></p>
          {site.offer && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.8 }} className="mt-1 max-w-[36ch] sm:max-w-none" {...edit('site', 'offer')}>{site.offer}</motion.p>}
          <motion.button type="button" onClick={() => goTo('work')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.8 }}
            className="link mt-4 text-lg [--ax:0] [--ay:4px]">{site.headings.explore} <ArrowDown /></motion.button>
        </div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3, duration: 0.8 }} className="flex items-end gap-5 text-sm">
          <ol className="flex flex-1 gap-3 lg:w-[30rem]" aria-label="Opening photographs">
            {frames.map((f, i) => (
              <li key={f.id} className="flex-1">
                <button type="button" onClick={() => setAt(i)} aria-current={i === at || undefined} aria-label={`Show ${f.subject}, ${placeLabel(placeOf(f))}`} className="block min-h-11 w-full text-left">
                  <span className="relative block h-px bg-bone/40">
                    {i === at && <motion.span key={`${at}${running}`} className="absolute inset-x-0 -top-px h-[2px] origin-left bg-bone" initial={{ scaleX: running ? 0 : 1 }} animate={{ scaleX: 1 }} transition={{ duration: running ? HOLD : 0, ease: 'linear' }} />}
                  </span>
                  <span className={`mt-2 hidden leading-snug transition-opacity duration-500 sm:block ${i === at ? '' : 'opacity-70'}`}>{f.subject}<br />{placeOf(f)?.name}</span>
                </button>
              </li>
            ))}
          </ol>
          {!reduced && <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the opening photographs' : 'Play the opening photographs'} className="grid size-11 shrink-0 place-items-center">{playing ? <Pause /> : <Play />}</button>}
        </motion.div>
        <p className="-mt-6 text-base sm:hidden" aria-live="off">{photo.subject}, {placeLabel(placeOf(photo))}</p>
      </motion.div>
    </section>
  );
}
