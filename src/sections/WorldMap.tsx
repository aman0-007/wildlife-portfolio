import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo';
import { select } from 'd3-selection';
import 'd3-transition';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { feature } from 'topojson-client';
import { edit } from '@/lib/preview';
import type { FeatureCollection } from 'geojson';
import { AnimatePresence, motion } from 'framer-motion';
import { places } from '@/data/locations';
import { site } from '@/data/site';
import type { Place } from '@/data/types';
import { useExhibition } from '@/components/Exhibition';
import { ArrowLeft, Minus, Plus } from '@/components/Icons';
import { PhotoButton } from '@/components/PhotoButton';
import { Loading } from '@/components/States';
import { useMedia } from '@/hooks';
import { coordinates, photosAt, placeLabel } from '@/lib/content';

/** The part of the globe worth showing: everything but Antarctica. */
const FRAME: GeoJSON.MultiPoint = { type: 'MultiPoint', coordinates: [[-168, 0], [178, 0], [0, 78], [0, -54]] };

function withoutAntarctica(land: FeatureCollection): FeatureCollection {
  return {
    ...land,
    features: land.features.map((f) => f.geometry.type !== 'MultiPolygon' ? f : {
      ...f, geometry: { ...f.geometry, coordinates: f.geometry.coordinates.filter(([ring]) => ring.some((point) => point[1] > -60)) },
    }),
  };
}

export function WorldMap() {
  const { place: selected, setPlace } = useExhibition();
  const stage = useRef<HTMLDivElement>(null);
  const behaviour = useRef<ZoomBehavior<HTMLDivElement, unknown> | null>(null);
  const [land, setLand] = useState<FeatureCollection | null>(null);
  const [failed, setFailed] = useState(false);
  const [near, setNear] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<ZoomTransform>(zoomIdentity);
  const [filter, setFilter] = useState('all');
  const [hover, setHover] = useState<string | null>(null);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');

  const regions = [...new Set(places.map((p) => p.region))];
  const countries = [...new Set(places.map((p) => p.country))].sort();
  const shown = places.filter((p) => filter === 'all' || p.region === filter || p.country === filter);
  const place = places.find((p) => p.id === selected);

  // The coastline is only fetched when the map comes near
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '900px' });
    io.observe(stage.current!);
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(stage.current!);
    return () => { io.disconnect(); ro.disconnect(); };
  }, []);

  const loadLand = useCallback(() => {
    setFailed(false);
    import('world-atlas/land-50m.json')
      .then((m) => { const t = m.default as any; setLand(withoutAntarctica(feature(t, t.objects.land) as unknown as FeatureCollection)); })
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => { if (near) loadLand(); }, [near, loadLand]);

  const { projection, landPath, gridPath } = useMemo(() => {
    const { w, h } = size;
    const projection = geoNaturalEarth1();
    if (w) {
      projection.fitExtent([[w * 0.03, h * 0.06], [w * 0.97, h * 0.94]], FRAME);
    }
    const path = geoPath(projection);
    return { projection, landPath: land && w ? path(land) ?? '' : '', gridPath: w ? path(geoGraticule10()) ?? '' : '' };
  }, [size, land]);

  useEffect(() => {
    if (!size.w) return;
    const z = zoom<HTMLDivElement, unknown>()
      .scaleExtent([1, 12]).translateExtent([[0, 0], [size.w, size.h]])
      // The page keeps the wheel and one-finger swipes
      .filter((e) => (e.type === 'wheel' ? e.ctrlKey || e.metaKey : e.type.startsWith('touch') ? e.touches.length > 1 : !e.button))
      .on('zoom', (e) => setView(e.transform));
    behaviour.current = z;
    const el = select(stage.current!);
    el.call(z).on('dblclick.zoom', null);
    return () => { el.on('.zoom', null); };
  }, [size]);

  const frame = useCallback((set: Place[], close = 6) => {
    const z = behaviour.current;
    if (!z || !stage.current || !size.w) return;
    let target = zoomIdentity;
    if (set.length) {
      const pts = set.map((p) => projection([p.lon, p.lat])!);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const k = Math.min(close, 0.62 / Math.max((x1 - x0) / size.w, (y1 - y0) / size.h, 0.001));
      target = zoomIdentity.translate(size.w / 2, size.h / 2).scale(Math.max(1, k)).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    }
    const el = select(stage.current);
    if (reduced) el.call(z.transform, target);
    else el.transition().duration(1300).call(z.transform, target);
  }, [projection, reduced, size]);

  // The map follows the chosen place, or else the filter
  useEffect(() => {
    if (place) frame([place], 5);
    else frame(filter === 'all' ? [] : places.filter((p) => p.region === filter || p.country === filter));
  }, [place, filter, frame]);

  const choose = (value: string) => { setFilter(value); setPlace(null); };
  const step = (by: number) => { if (stage.current) behaviour.current?.scaleBy(select(stage.current).transition().duration(400) as any, by); };

  return (
    <section id="map" tabIndex={-1} data-tone="dark" aria-labelledby="map-title" className="bg-char pt-20 text-bone outline-none lg:pt-24">
      <div className="gutter flex flex-wrap items-end justify-between gap-x-12 gap-y-4 pb-6">
        <h2 id="map-title" className="t-lg" {...edit('site', 'headings.map')}>{site.headings.map}</h2>
        <div className="flex max-w-full flex-wrap items-center gap-x-7 gap-y-1">
          <div role="group" aria-label="Filter the map by region" className="flex flex-wrap gap-x-7">
            {['all', ...regions].map((r) => (
              <button key={r} type="button" aria-pressed={filter === r} onClick={() => choose(r)}
                className={`relative min-h-11 transition-colors ${filter === r ? '' : 'text-ash hover:text-bone'}`}>
                {r === 'all' ? 'Everywhere' : r}
                {filter === r && <motion.span layoutId="region-mark" className="absolute inset-x-0 bottom-1.5 h-[2px] bg-lichen" transition={{ duration: 0.5, ease: [0.22, 0.8, 0.24, 1] }} />}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-3 text-ash">Country
            <select id="map-country" className="field !w-40 text-bone" value={countries.includes(filter) ? filter : ''} onChange={(e) => choose(e.target.value || 'all')}>
              <option value="">Any</option>
              {countries.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="grid lg:h-[min(82svh,820px)] lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div ref={stage} className="relative h-[19rem] cursor-grab sm:h-[58svh] touch-pan-y overflow-hidden bg-[#101310] active:cursor-grabbing lg:h-full">
          <svg className="absolute inset-0 size-full" aria-hidden>
            <g transform={view.toString()}>
              <path d={gridPath} fill="none" stroke="#efece4" strokeOpacity="0.07" strokeWidth={1 / view.k} />
              <path d={landPath} fill="#33473a" />
            </g>
          </svg>
          {!land && !failed && <div className="absolute inset-0"><Loading label="Drawing the coastlines" /></div>}
          {failed && <div className="absolute inset-0 grid place-content-center gap-1 text-center"><p>The map outline did not load. The places below still open.</p><button type="button" className="link justify-self-center" onClick={loadLand}>Try again</button></div>}
          {size.w > 0 && shown.map((p) => {
            const [x, y] = view.apply(projection([p.lon, p.lat])!);
            if (x < -20 || y < -20 || x > size.w + 20 || y > size.h + 20) return null;
            const on = p.id === selected;
            const named = on || hover === p.id || (filter !== 'all' && !place);
            // Labels point left near the right edge, or when a neighbour sits where the label would go
            const crowded = shown.some((q) => {
              const [qx, qy] = view.apply(projection([q.lon, q.lat])!);
              return q !== p && qx > x && qx - x < 130 && Math.abs(qy - y) < 24;
            });
            const flip = x > size.w * 0.66 || (crowded && x > 130);
            return (
              <button key={p.id} type="button" aria-label={`${placeLabel(p)}, ${photosAt(p.id).length} photographs`} aria-pressed={on}
                onClick={() => setPlace(on ? null : p.id)} onPointerEnter={() => setHover(p.id)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(p.id)} onBlur={() => setHover(null)}
                className="absolute -ml-4 -mt-4 grid size-8 place-items-center rounded-full" style={{ left: x, top: y, zIndex: on || hover === p.id ? 5 : 1 }}>
                {on && <span aria-hidden className="absolute size-6 animate-ping rounded-full bg-lichen/40" />}
                <span className={`block rounded-full ring-[3px] ring-char/70 transition-all duration-300 ${on ? 'size-4 bg-bone' : 'size-2.5 bg-lichen'}`} />
                <span aria-hidden className={`pointer-events-none absolute whitespace-nowrap bg-char px-2 py-0.5 text-sm transition-opacity duration-200 ${flip ? 'right-7' : 'left-7'} ${named ? '' : 'opacity-0'}`}>{p.name}</span>
              </button>
            );
          })}
          <div className="absolute bottom-3 left-3 z-10 flex bg-char">
            <button type="button" aria-label="Zoom in" onClick={() => step(1.7)} className="grid size-11 place-items-center hover:text-lichen"><Plus /></button>
            <button type="button" aria-label="Zoom out" onClick={() => step(1 / 1.7)} className="grid size-11 place-items-center hover:text-lichen"><Minus /></button>
          </div>
        </div>

        <div data-lenis-prevent className="bg-forest lg:overflow-y-auto" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            {place ? (
              <motion.div key={place.id} className="p-5 pb-10 sm:p-7" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                <button type="button" onClick={() => setPlace(null)} className="-ml-1 flex min-h-11 items-center gap-3 text-ash hover:text-bone"><ArrowLeft /> All places</button>
                <h3 className="t-md mt-2" {...edit('locations', place.id)}>{place.name}</h3>
                <p className="mt-1 text-sm text-ash">{place.country}. {coordinates(place)}</p>
                <p className="mt-3" {...edit('locations', place.id)}>{place.description}</p>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  {photosAt(place.id).map((p, i, set) => <div key={p.id} className={i === 0 ? 'col-span-2' : ''}><PhotoButton photo={p} set={set} sizes="25rem" ratio={i === 0 ? 1.4 : 1} caption={i === 0} /></div>)}
                </div>
              </motion.div>
            ) : (
              <motion.ul key="list" className="grid gap-x-8 p-5 pb-10 sm:grid-cols-2 sm:p-7 lg:grid-cols-1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                {shown.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setPlace(p.id)} onPointerEnter={() => setHover(p.id)} onPointerLeave={() => setHover(null)}
                      className="flex min-h-11 w-full items-baseline justify-between gap-4 py-2 text-left hover:text-lichen">
                      <span className="font-display text-xl leading-tight">{p.name}</span><span className="shrink-0 text-sm text-ash">{p.country}</span>
                    </button>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
