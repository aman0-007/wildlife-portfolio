import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { animate, AnimatePresence, motion, useMotionValue, useTransform } from 'framer-motion';
import { Link } from 'react-router';
import { site } from '@/data/site';
import { species } from '@/data/species';
import { trips } from '@/data/trips';
import type { Trip } from '@/data/types';
import { useExhibition } from '@/components/Exhibition';
import { ArrowLeft, ArrowRight } from '@/components/Icons';
import { PhotoFrame } from '@/components/PhotoFrame';
import { Lines } from '@/components/Reveal';
import { useMedia } from '@/hooks';
import { findPhoto, findPlace, placeLabel } from '@/lib/content';
import { isNow, MONTHS, monthsOf, span, today, upcoming, yearPosition } from '@/lib/dates';
import { imageFor } from '@/lib/image';
import { edit } from '@/lib/preview';

const mod = (n: number, by: number) => ((n % by) + by) % by;
/** A point on the ring. Degrees run clockwise from the top. */
const point = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [300 + r * Math.sin(a), 300 - r * Math.cos(a)] as const; };
/** The middle of a month sits at its number times 30 degrees. */
const degrees = (position: number) => (position - 0.5) * 30;
function arc(from: number, to: number, r: number) {
  const end = Math.max(from + 3, to);
  return `M${point(from, r).join(' ')}A${r} ${r} 0 ${end - from > 180 ? 1 : 0} 1 ${point(end, r).join(' ')}`;
}
const TICKS = Array.from({ length: 120 }, (_, i) => i * 3 - 15);

/** Twelve months on a ring that turns, with the trips lying on it. */
export function Year() {
  const { months } = site.year;
  const { open, goTo, setEnquiry, setPlace } = useExhibition();
  const beside = useMedia('(min-width: 1024px)');
  const still = useMedia('(prefers-reduced-motion: reduce)');
  const pointer = beside ? 90 : 0;
  const now = today();
  const ahead = upcoming(trips);
  const thisMonth = Number(now.slice(5, 7)) - 1;
  const [month, setMonth] = useState(thisMonth);
  const [slug, setSlug] = useState<string | null>(null);
  const turn = useMotionValue(-thisMonth * 30);
  const rotate = useTransform(turn, (t) => t + pointer);
  const ring = useRef<SVGSVGElement>(null);
  const grab = useRef<{ angle: number; from: number; moved: number; speed: number; time: number } | null>(null);

  const trip = ahead.find((t) => t.slug === slug);
  const entry = months[month];
  const photo = (trip?.photo && findPhoto(trip.photo)) || (entry && findPhoto(entry.photo)) || undefined;
  const animals = (entry?.species ?? []).flatMap((s) => species.find((x) => x.slug === s) ?? []);
  const shown = month < thisMonth ? Number(now.slice(0, 4)) + 1 : Number(now.slice(0, 4));
  const arcs = useMemo(() => ahead.map((t) => { const a = degrees(yearPosition(t.from)); let b = degrees(yearPosition(t.to)); if (b < a) b += 360; return { t, a, b }; }), [ahead]);

  /** Turns the shortest way round, and opens what happens then. */
  function settle(m: number, choose?: string) {
    const target = turn.get() + mod(-m * 30 - turn.get() + 180, 360) - 180;
    animate(turn, target, still ? { duration: 0 } : { type: 'spring', stiffness: 60, damping: 15 });
    setMonth(m);
    setSlug(choose ?? ahead.find((t) => monthsOf(t).includes(m))?.slug ?? null);
  }
  const angleAt = (e: PointerEvent) => { const r = ring.current!.getBoundingClientRect(); return (Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180) / Math.PI; };
  const down = (e: PointerEvent) => { turn.stop(); e.currentTarget.setPointerCapture(e.pointerId); grab.current = { angle: angleAt(e), from: turn.get(), moved: 0, speed: 0, time: e.timeStamp }; };
  const move = (e: PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const a = angleAt(e), d = mod(a - g.angle + 180, 360) - 180;
    g.speed = d / Math.max(1, e.timeStamp - g.time); g.time = e.timeStamp; g.angle = a; g.moved += Math.abs(d);
    turn.set(turn.get() + d);
    const m = mod(Math.round(-turn.get() / 30), 12);
    if (m !== month) { setMonth(m); setSlug(ahead.find((t) => monthsOf(t).includes(m))?.slug ?? null); }
  };
  const up = (e: PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    grab.current = null;
    // A click goes to the month under it, a throw runs on a little
    if (g.moved < 2) settle(mod(Math.round((angleAt(e) - pointer - turn.get()) / 30), 12));
    else settle(mod(Math.round(-(turn.get() + (e.timeStamp - g.time < 80 ? Math.max(-90, Math.min(90, g.speed * 160)) : 0)) / 30), 12));
  };
  const key = (e: KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (d) { e.preventDefault(); settle(mod(month + d, 12)); }
  };
  const choose = (t: Trip) => (t.slug === slug ? setSlug(null) : settle(monthsOf(t)[0], t.slug));

  return (
    <section id="year" tabIndex={-1} data-tone="dark" aria-labelledby="year-title" className="overflow-clip text-bone outline-none transition-colors duration-1000"
      style={{ backgroundColor: photo ? `color-mix(in oklab, ${imageFor(photo).color} 24%, #10130f)` : 'var(--color-char)' }}>
      <div className="gutter flex flex-wrap items-baseline justify-between gap-x-12 gap-y-2 pt-20 lg:pt-20">
        <h2 id="year-title" className="t-lg" {...edit('site', 'headings.year')}><Lines onScroll lines={[site.headings.year]} /></h2>
        <p className="max-w-[40ch] opacity-85" {...edit('site', 'headings.yearLine')}>{site.headings.yearLine}</p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-[5vw] pb-20 pt-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:pb-16 lg:pt-0">
        <div className="relative mx-auto aspect-square w-[118vw] max-w-[40rem] max-sm:-ml-[9vw] lg:-ml-[5vw] lg:w-[min(54vw,max(38rem,80svh))] lg:max-w-none">
          <svg ref={ring} viewBox="0 0 600 600" role="slider" tabIndex={0} aria-label="Month of the year" aria-valuemin={1} aria-valuemax={12} aria-valuenow={month + 1} aria-valuetext={MONTHS[month]}
            onKeyDown={key} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { grab.current = null; settle(month); }}
            className="absolute inset-0 size-full cursor-grab touch-pan-y select-none rounded-full outline-none active:cursor-grabbing focus-visible:outline-2 focus-visible:-outline-offset-8">
            <circle cx="300" cy="300" r="298" fill="transparent" />
            <motion.g style={{ rotate, transformOrigin: '300px 300px', transformBox: 'view-box' }}>
              {TICKS.map((d) => { const big = mod(d - 15, 30) === 0; const [a, b] = point(d, 213), [x, y] = point(d, big ? 231 : 219); return <line key={d} x1={a} y1={b} x2={x} y2={y} stroke="currentColor" strokeOpacity={big ? 0.7 : 0.3} />; })}
              {arcs.map(({ t, a, b }) => <path key={t.slug} d={arc(a, b, 224)} stroke="var(--color-lichen)" strokeWidth={t.slug === slug ? 11 : 6} fill="none" className="transition-[stroke-width] duration-300" />)}
              {(() => { const d = degrees(yearPosition(now)); const [x, y] = point(d, 205); return <circle cx={x} cy={y} r="4.500" fill="var(--color-bone)" />; })()}
              {MONTHS.map((m, i) => {
                const [x, y] = point(i * 30, beside ? 240 : 250);
                return <text key={m} x={x} y={y} transform={`rotate(${i * 30 - (beside ? 90 : 0)} ${x} ${y})`} textAnchor={beside ? 'start' : 'middle'} dominantBaseline="middle" fill="currentColor" className={`font-display transition-opacity duration-300 ${i === month ? 'text-[23px]' : 'text-[19px] opacity-60'}`}>{beside ? m.slice(0, 3) : m}</text>;
              })}
            </motion.g>
          </svg>
          <button type="button" data-cursor={photo ? 'View' : undefined} disabled={!photo} aria-label={photo ? `View ${photo.title}: ${photo.alt}` : undefined} onClick={() => photo && open([photo], 0)} {...(trip?.photo ? edit('trips', trip.slug) : edit('site', `year.months.${month}`))}
            className="absolute inset-[16.500%] overflow-hidden rounded-full">
            <AnimatePresence initial={false}>
              {photo && <motion.span key={photo.id} className="absolute inset-0 block" initial={{ opacity: 0, scale: 1.12 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: [0.22, 0.8, 0.24, 1] }}><PhotoFrame photo={photo} sizes="(min-width: 1024px) 40vw, 80vw" ratio={null} decorative className="h-full" editAs={{}} /></motion.span>}
            </AnimatePresence>
          </button>
        </div>

        <div className="px-[clamp(1.125rem,4.2vw,4.5rem)] max-lg:-mt-2 lg:pl-0">
          <div aria-live="polite" className="lg:min-h-[13.500rem]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={month} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
                <h3 className="t-xl">{MONTHS[month]} <span className="align-top font-sans text-base tracking-normal opacity-75">{shown}</span></h3>
                <p className="prose-field mt-2 max-w-[34ch]" {...edit('site', `year.months.${month}`)}>{entry?.line}</p>
                {animals.length > 0 && <p className="mt-2 flex flex-wrap items-center gap-x-5">{animals.map((s) => <Link key={s.slug} to={`/species/${s.slug}`} className="link">{s.name}</Link>)}</p>}
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="-ml-3 mb-6 mt-2 flex">
            <button type="button" aria-label="Month before" onClick={() => settle(mod(month - 1, 12))} className="grid size-11 place-items-center hover:text-lichen"><ArrowLeft /></button>
            <button type="button" aria-label="Month after" onClick={() => settle(mod(month + 1, 12))} className="grid size-11 place-items-center hover:text-lichen"><ArrowRight /></button>
          </div>
          {ahead.length > 0 && (
            <>
              <ul>
                {ahead.map((t) => {
                  const on = t.slug === slug, place = findPlace(t.location);
                  return (
                    <li key={t.slug} className="border-t border-bone/20 last:border-b">
                      <button type="button" aria-expanded={on} onClick={() => choose(t)} className={`grid w-full items-baseline gap-x-6 py-3 text-left transition-opacity duration-300 sm:grid-cols-[minmax(0,1fr)_auto] ${on ? '' : 'opacity-75 hover:opacity-100'}`}>
                        <span className="font-display text-2xl" {...edit('trips', t.slug)}>{t.title}</span>
                        <span className="text-sm">{isNow(t) ? <span className="flex items-center gap-2 text-lichen"><span className="size-2 animate-pulse rounded-full bg-lichen" />There now</span> : span(t)}</span>
                      </button>
                      <AnimatePresence initial={false}>
                        {on && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: [0.22, 0.8, 0.24, 1] }} className="overflow-hidden">
                            <p className="text-sm opacity-85">{t.kind}. {placeLabel(place)}{isNow(t) && `. ${span(t)}`}{t.price && `. ${t.price}`}</p>
                            <p className="mt-2 max-w-[52ch]" {...edit('trips', t.slug)}>{t.note}</p>
                            <div className="flex flex-wrap items-center gap-x-7 pb-3">
                              {t.access === 'open' && !isNow(t) && <button type="button" className="link" onClick={() => { setEnquiry({ trip: t.slug }); goTo('contact'); }}>Ask to join <ArrowRight /></button>}
                              {t.access === 'full' && <p className="flex min-h-11 items-center">Fully booked</p>}
                              {place && <button type="button" className="link" onClick={() => { setPlace(place.id); goTo('map'); }}>Find on the map</button>}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
              {site.showSampleCredits && <p className="mt-3 text-sm opacity-75">Sample dates, to be replaced.</p>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
