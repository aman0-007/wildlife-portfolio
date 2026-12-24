import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { site } from '@/data/site';
import type { Photo } from '@/data/types';
import { useExhibition } from '@/components/Exhibition';
import { PhotoFrame } from '@/components/PhotoFrame';
import { useMedia } from '@/hooks';
import { findPhoto, placeLabel, placeOf } from '@/lib/content';
import { edit } from '@/lib/preview';

const minutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m) % 60).padStart(2, '0')}`;
/** Height of the sun at a minute of the day, from 0 (midnight) to 1 (noon). */
const sun = (m: number) => (1 - Math.cos((m / 1440) * 2 * Math.PI)) / 2;
const CURVE = 'M' + Array.from({ length: 49 }, (_, i) => `${(i / 48) * 100} ${(1 - sun(i * 30)) * 100}`).join('L');
const ease = (t: number) => t * t * (3 - 2 * t);

function Layer({ photo, i, at, still }: { photo: Photo; i: number; at: MotionValue<number>; still: boolean }) {
  const opacity = useTransform(at, [i - 0.7, i - 0.3], [0, 1]);
  const scale = useTransform(at, [i - 0.7, i + 1], still ? [1, 1] : [1.14, 1]);
  return (
    <motion.div className="absolute inset-0" style={{ opacity: i ? opacity : 1 }}>
      <motion.div className="h-full" style={{ scale }}><PhotoFrame photo={photo} sizes="100vw" ratio={null} className="h-full" decorative /></motion.div>
    </motion.div>
  );
}

/** From first light to the dead of night: scrolling moves the clock, and the light follows. */
export function Day() {
  const ref = useRef<HTMLElement>(null), dial = useRef<HTMLSpanElement>(null), orb = useRef<HTMLSpanElement>(null);
  const { open, scrollTo } = useExhibition();
  const still = useMedia('(prefers-reduced-motion: reduce)');
  const moments = site.day.moments
    .flatMap((m, index) => { const photo = findPhoto(m.photo); return photo ? [{ ...m, photo, index, min: minutes(m.time) }] : []; })
    .sort((a, b) => a.min - b.min);
  const last = moments.length - 1;
  const photos = moments.map((m) => m.photo);
  const [now, setNow] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const at = useTransform(scrollYProgress, (p) => p * last);

  const minuteAt = (v: number) => {
    const i = Math.min(Math.max(0, Math.floor(v)), Math.max(0, last - 1));
    const a = moments[i], b = moments[Math.min(i + 1, last)];
    return a ? a.min + (b.min - a.min) * ease(Math.min(1, v - i)) : 0;
  };
  const place = (m: number) => ({ left: `${(m / 1440) * 100}%`, top: `${(1 - sun(m)) * 100}%` });
  useMotionValueEvent(at, 'change', (v) => {
    const m = minuteAt(v);
    if (dial.current) { const [h, mm] = clock(m).split(':'); dial.current.children[0].textContent = h; dial.current.children[2].textContent = mm; }
    if (orb.current) { Object.assign(orb.current.style, place(m)); orb.current.dataset.night = String(sun(m) < 0.5); }
    setNow(Math.min(last, Math.max(0, Math.round(v))));
  });
  if (last < 1) return null;

  const current = moments[Math.min(now, last)];
  const start = minuteAt(at.get());
  const jump = (i: number) => {
    const el = ref.current!;
    scrollTo(el.getBoundingClientRect().top + scrollY + ((el.offsetHeight - innerHeight) * i) / last);
  };
  return (
    <section ref={ref} id="day" tabIndex={-1} data-tone="dark" data-over aria-labelledby="day-title" className="relative bg-char text-bone outline-none" style={{ height: `${100 + last * 45}svh` }}>
      <div className="sticky top-0 h-svh min-h-[34rem] overflow-hidden">
        {moments.map((m, i) => <Layer key={m.index} photo={m.photo} i={i} at={at} still={still} />)}
        <button type="button" data-cursor="View" aria-label={`View ${current.photo.title}: ${current.photo.alt}`} onClick={() => open(photos, moments.indexOf(current))} {...edit('site', 'day')}
          className="absolute inset-0 bg-[linear-gradient(rgb(12_14_11/0.55),transparent_30%,transparent_42%,rgb(12_14_11/0.88))] -outline-offset-4" />
        <div className="gutter pointer-events-none absolute inset-0 flex flex-col justify-between pb-6 pt-20 sm:pb-9">
          <h2 id="day-title" className="t-md">{site.headings.day}</h2>
          <div>
            <div className="grid items-end gap-x-14 gap-y-1 lg:grid-cols-[auto_minmax(0,1fr)]">
              <span ref={dial} aria-hidden className="font-display text-[clamp(5.5rem,17vw,15rem)] leading-[0.86] tracking-[-0.03em]"><span className="tabular-nums">{clock(start).slice(0, 2)}</span><span className="mx-[0.03em]">:</span><span className="tabular-nums">{clock(start).slice(3)}</span></span>
              <div className="min-h-[7.5rem] lg:min-h-0 lg:pb-4">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={current.index} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
                    <p className="prose-field max-w-[34ch]">{current.line}</p>
                    <p className="mt-1 text-base opacity-85">{current.photo.subject}. {placeLabel(placeOf(current.photo))}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
            <div className="relative mr-16 mt-5 h-14 sm:h-20">
              <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" fill="none" stroke="currentColor">
                <path d={CURVE} strokeOpacity="0.45" vectorEffect="non-scaling-stroke" /><path d="M0 50H100" strokeOpacity="0.25" vectorEffect="non-scaling-stroke" />
              </svg>
              {moments.map((m, i) => (
                <button key={m.index} type="button" onClick={() => jump(i)} aria-label={`Go to ${m.time}`} aria-current={i === now || undefined} style={place(m.min)}
                  className="pointer-events-auto absolute -ml-5 -mt-5 grid size-10 place-items-center"><span className="size-1.5 rounded-full bg-bone" /></button>
              ))}
              <span ref={orb} aria-hidden data-night={sun(start) < 0.5} style={place(start)} className="absolute -ml-2.5 -mt-2.5 size-5 rounded-full border-2 border-lichen bg-lichen transition-colors duration-500 data-[night=true]:bg-char" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
