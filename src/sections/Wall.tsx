import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { motion } from 'framer-motion';
import { site } from '@/data/site';
import { useExhibition } from '@/components/Exhibition';
import { ArrowRight } from '@/components/Icons';
import { PhotoFrame } from '@/components/PhotoFrame';
import { Lines } from '@/components/Reveal';
import { useMedia } from '@/hooks';
import { printable } from '@/lib/content';
import { imageFor } from '@/lib/image';
import { edit } from '@/lib/preview';

/** Everything in the room is measured in centimetres. */
const FLOOR = 25, EYE = 146, FRAME = 2, MOUNT = 5;
const isLight = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 125; };
const inches = (cm: number) => Math.round(cm / 2.54);

/** Plain shapes in the colour of the wall: they are here to give the scale, not to be looked at. */
const shade = (by: string) => `color-mix(in oklab, var(--thing), ${by})`;
const Sofa = () => (
  <svg viewBox="0 0 210 82" className="block size-full overflow-visible" fill="var(--thing)" aria-hidden>
    <ellipse cx="105" cy="80" rx="104" ry="4" fill="#000" opacity=".22" style={{ filter: 'blur(3px)' }} />
    <path d="M20 72h4l-1 9h-2zM186 72h4l-1 9h-2z" fill={shade('black 45%')} />
    <path d="M14 12Q14 3 23 3H187Q196 3 196 12V60H14z" fill={shade('black 7%')} />
    <path d="M22 16Q22 9 30 9H97Q104 9 104 16V48H22zM106 16Q106 9 113 9H180Q188 9 188 16V48H106z" fill={shade('white 5%')} />
    <rect x="17" y="43" width="87.5" height="17" rx="5" fill={shade('white 9%')} /><rect x="105.5" y="43" width="87.5" height="17" rx="5" fill={shade('white 9%')} />
    <rect x="10" y="59" width="190" height="15" rx="3" fill={shade('black 5%')} />
    <path d="M1 38Q1 28 10 28T19 38V74H5Q1 74 1 70zM191 38Q191 28 200 28T209 38V70Q209 74 205 74H191z" />
    <path d="m126 44 5-21q1-4 5-3l19 5q4 1 3 5l-4 14z" fill={shade('black 16%')} />
  </svg>
);
const Lamp = () => (
  <svg viewBox="0 0 46 158" className="block size-full" fill="var(--thing)" aria-hidden><path d="M11 0h24l11 30H0z" fill={shade('white 12%')} /><rect x="22" y="30" width="2" height="125" /><rect x="9" y="154" width="28" height="4" rx="2" /></svg>
);

export function Wall() {
  const { hung, setHung, setEnquiry, goTo } = useExhibition();
  const { prints, headings } = site;
  const photos = printable();
  const stage = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null), file = useRef<HTMLInputElement>(null);
  const still = useMedia('(prefers-reduced-motion: reduce)');
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [chosen, setChosen] = useState('');
  const [sizeAt, setSize] = useState(3);
  const [frameAt, setFrame] = useState(0);
  const [wallAt, setWall] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: EYE });
  const [own, setOwn] = useState<string | null>(null);
  const [ownWidth, setOwnWidth] = useState(320);
  const [problem, setProblem] = useState('');
  const grab = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const [held, setHeld] = useState(false);

  useLayoutEffect(() => {
    const el = stage.current!;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Sent here from the lightbox
  useEffect(() => { if (hung) { setChosen(hung); setHung(null); } }, [hung, setHung]);
  useEffect(() => () => { if (own) URL.revokeObjectURL(own); }, [own]);

  const photo = photos.find((p) => p.id === chosen) ?? photos.find((p) => imageFor(p).ratio > 1.2) ?? photos[0];
  const size = prints.sizes[Math.min(sizeAt, prints.sizes.length - 1)], frame = prints.frames[Math.min(frameAt, prints.frames.length - 1)], wall = prints.walls[Math.min(wallAt, prints.walls.length - 1)];
  useEffect(() => {
    const row = strip.current, el = row?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (row && el) row.scrollTo({ left: el.offsetLeft - row.clientWidth / 2 + el.offsetWidth / 2, behavior: 'smooth' });
  }, [photo?.id]);
  if (!photo || !size || !frame || !wall) return null;

  const ratio = imageFor(photo).ratio;
  const w = ratio >= 1 ? size.long : size.long * ratio, h = ratio >= 1 ? size.long / ratio : size.long;
  const edge = (frame.bare ? 0 : FRAME) + (frame.mount ? MOUNT : 0);
  const outerW = w + edge * 2, outerH = h + edge * 2;
  // Pixels per centimetre
  const k = box.w ? (own ? box.w / ownWidth : Math.min(box.w / 190, box.h / 250)) : 0;
  const wide = k ? box.w / k : 0, high = k ? box.h / k : 0, ground = own ? 0 : FLOOR;
  const limit = ({ x, y }: { x: number; y: number }) => {
    const side = Math.max(0, (wide - outerW) / 2 - 2), low = outerH / 2 + 4, top = high - ground - outerH / 2 - 7;
    return { x: Math.min(side, Math.max(-side, x)), y: top < low ? top : Math.min(top, Math.max(low, y)) };
  };
  // Above the sofa if there is room, otherwise as high as it goes
  const at = limit({ x: pos.x, y: own ? pos.y : Math.max(pos.y, held ? 0 : Math.min(pos.y, 86 + outerH / 2)) });
  const light = own ? false : isLight(wall.color);
  const tone = { '--wall': wall.color, '--thing': `color-mix(in oklab, ${wall.color}, ${light ? 'black 30%' : 'white 13%'})`, '--floor': `color-mix(in oklab, ${wall.color}, ${light ? 'black 16%' : 'black 34%'})` } as CSSProperties;
  const label = `${Math.round(w)} × ${Math.round(h)} cm`;

  const down = (e: PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); grab.current = { px: e.clientX, py: e.clientY, ...at }; setHeld(true); };
  const move = (e: PointerEvent) => { const g = grab.current; if (g) setPos(limit({ x: g.x + (e.clientX - g.px) / k, y: g.y - (e.clientY - g.py) / k })); };
  const up = () => { grab.current = null; setHeld(false); };
  const nudge = (e: KeyboardEvent) => {
    const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
    if (d) { e.preventDefault(); setPos(limit({ x: at.x + d[0], y: at.y + d[1] })); }
  };
  async function useOwn(f?: File) {
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.src = url;
    try { await img.decode(); setOwn(url); setProblem(''); setPos({ x: 0, y: 150 }); } catch { URL.revokeObjectURL(url); setProblem('That picture could not be opened. A JPG or PNG works best.'); }
  }
  const pick = (on: boolean) => `min-h-11 border-b-2 text-left transition-colors ${on ? 'border-clay' : 'border-transparent opacity-70 hover:opacity-100'}`;

  return (
    <section id="wall" tabIndex={-1} data-tone={light ? 'bone' : 'dark'} aria-labelledby="wall-title" className="bg-bone text-ink outline-none">
      <div ref={stage} style={tone} className={`relative h-[62svh] min-h-[27rem] overflow-hidden bg-[var(--wall)] transition-colors duration-700 lg:h-[66svh] ${light ? 'text-ink' : 'text-bone'}`}>
        {own ? <img src={own} alt="Your wall" className="absolute inset-0 size-full object-cover" /> : (
          <div aria-hidden>
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgb(255_255_255/0.2),transparent_60%),linear-gradient(to_right,transparent_60%,rgb(0_0_0/0.14))]" />
            <div className="absolute -top-[12%] left-[7%] grid h-[72%] w-[34%] -skew-x-[24deg] grid-cols-2 grid-rows-2 gap-[2.2%] opacity-60 blur-[7px] mix-blend-soft-light">{[0, 1, 2, 3].map((i) => <span key={i} className="bg-[#fff3d6]" />)}</div>
            <div className="absolute inset-x-0 bottom-0 bg-[var(--floor)] transition-colors duration-700" style={{ height: FLOOR * k }}><div className="absolute inset-x-0 top-0 bg-[var(--thing)] opacity-50 transition-colors duration-700" style={{ height: Math.max(2, 1.2 * k) }} /></div>
          </div>
        )}
        <div className="gutter pointer-events-none absolute inset-x-0 top-0 grid gap-x-10 pt-8 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-baseline lg:pt-10">
          <h2 id="wall-title" className={`t-lg pointer-events-auto justify-self-start ${own ? 'bg-char px-4 text-bone' : ''}`} {...edit('site', 'headings.wall')}><Lines onScroll lines={[headings.wall]} /></h2>
          {!own && <p className="pointer-events-auto hidden max-w-[30ch] xl:block sm:justify-self-end sm:text-right" {...edit('site', 'headings.wallLine')}>{headings.wallLine}</p>}
        </div>

        {k > 0 && (
          <div role="group" tabIndex={0} aria-label={`${photo.title}, ${label}. Move it with the arrow keys.`} onKeyDown={nudge} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            className="group absolute z-[1] cursor-grab touch-none select-none outline-offset-8 active:cursor-grabbing"
            style={{ width: outerW * k, height: outerH * k, left: box.w / 2 + (at.x - outerW / 2) * k, bottom: (ground + at.y - outerH / 2) * k, transition: held ? 'none' : 'width .7s var(--ease-film), height .7s var(--ease-film), left .7s var(--ease-film), bottom .7s var(--ease-film)' }}>
            <motion.div key={photo.id} className="size-full origin-top" initial={still ? false : { rotate: -2.2, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} transition={{ rotate: { type: 'spring', stiffness: 70, damping: 4.500, mass: 0.7 }, opacity: { duration: 0.35 } }}>
              <div className="size-full transition-[padding,background-color] duration-500" style={{ padding: frame.bare ? 0 : FRAME * k, background: frame.bare ? 'none' : `linear-gradient(135deg, color-mix(in oklab, ${frame.color}, white 14%), ${frame.color} 40%, color-mix(in oklab, ${frame.color}, black 16%))`, boxShadow: held ? `${3 * k}px ${7 * k}px ${12 * k}px rgb(0 0 0 / .36)` : `${1.2 * k}px ${2.500 * k}px ${5 * k}px rgb(0 0 0 / .38), 0 0 ${k}px rgb(0 0 0 / .3)` }}>
                <div className="size-full bg-[#f7f5ef] transition-[padding] duration-500" style={{ padding: frame.mount ? MOUNT * k : 0, boxShadow: frame.bare ? 'none' : `inset ${0.4 * k}px ${0.6 * k}px ${1.2 * k}px rgb(0 0 0 / .4)` }}>
                  <PhotoFrame photo={photo} sizes="(min-width: 1024px) 45vw, 90vw" ratio={null} className="size-full" />
                </div>
              </div>
            </motion.div>
            <span aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-full mb-2 hidden items-center gap-2 whitespace-nowrap text-base sm:flex transition-opacity ${own ? 'text-white [text-shadow:0_1px_3px_#000]' : ''} ${held ? 'opacity-0' : ''}`}><span className="h-px flex-1 bg-current" />{Math.round(w)} cm<span className="h-px flex-1 bg-current" /></span>
          </div>
        )}
        {!own && k > 0 && (
          <div aria-hidden className="pointer-events-none absolute inset-0 z-[2]">
            <div className="absolute" style={{ width: 210 * k, height: 82 * k, left: box.w / 2 - 105 * k, bottom: 9 * k }}><Sofa /></div>
            {wide > 330 && <div className="absolute" style={{ width: 46 * k, height: 158 * k, left: box.w / 2 + 122 * k, bottom: 16 * k }}><Lamp /></div>}
          </div>
        )}
      </div>

      <div className="gutter grid gap-x-14 gap-y-6 pb-12 pt-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:pb-10">
        <div className="min-w-0">
          <div ref={strip} role="group" aria-label="Choose a photograph" className="scroller relative flex gap-2 [scroll-snap-type:none]">
            {photos.map((p) => (
              <button key={p.id} type="button" aria-pressed={p === photo} aria-label={p.title} onClick={() => setChosen(p.id)} className={`transition-opacity duration-300 ${p === photo ? '' : 'opacity-60 hover:opacity-100'}`}>
                <span className="block" style={{ width: `calc(5rem * ${Math.min(1.7, imageFor(p).ratio)})` }}><PhotoFrame photo={p} sizes="8rem" ratio={null} decorative className="h-20" editAs={{}} /></span>
                <span className={`mt-1.5 block h-[2px] ${p === photo ? 'bg-clay' : ''}`} />
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-8" aria-live="polite">
            <p className="font-display text-2xl">{photo.title}</p>
            <p className="text-stone">{label}, {inches(w)} × {inches(h)} in{edge > 0 && <>. Framed {Math.round(outerW)} × {Math.round(outerH)} cm</>}</p>
          </div>
          <p className="mt-3 max-w-[56ch] text-stone" {...edit('site', 'prints.note')}>{prints.note}</p>
        </div>

        <div className="space-y-3">
          <div role="group" aria-label="Size, by the long side" className="flex flex-wrap gap-x-6" {...edit('site', 'prints.sizes')}>
            {prints.sizes.map((s, i) => <button key={i} type="button" aria-pressed={s === size} onClick={() => setSize(i)} className={`font-display text-xl ${pick(s === size)}`}>{s.long} cm</button>)}
          </div>
          <div className="flex flex-wrap gap-x-10 gap-y-3">
            <div role="group" aria-label="Frame" className="flex flex-wrap gap-x-5" {...edit('site', 'prints.frames')}>
              {prints.frames.map((f, i) => <button key={i} type="button" aria-pressed={f === frame} onClick={() => setFrame(i)} className={`flex items-center gap-2.5 text-base ${pick(f === frame)}`}><span className={`size-5 border-[4px] outline outline-ink/25 ${f.bare ? 'border-dashed !border' : ''}`} style={{ borderColor: f.bare ? 'currentColor' : `color-mix(in oklab, ${f.color}, white 12%)` }} />{f.name}</button>)}
            </div>
            <div role="group" aria-label="Wall colour" className="-ml-1.5 flex flex-wrap items-center" {...edit('site', 'prints.walls')}>
              {prints.walls.map((c, i) => <button key={i} type="button" aria-pressed={!own && c === wall} aria-label={`${c.name} wall`} title={c.name} onClick={() => { setWall(i); setOwn(null); }} className="grid size-11 place-items-center"><span className={`size-7 rounded-full border border-ink/40 outline-2 outline-offset-2 transition-[outline-color] ${!own && c === wall ? 'outline-clay' : 'outline-transparent'}`} style={{ background: c.color }} /></button>)}
            </div>
          </div>
          <div>
            <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void useOwn(e.target.files?.[0]); e.target.value = ''; }} />
            {own ? (
              <div className="flex flex-wrap items-center gap-x-6"><label className="flex min-h-11 flex-1 items-center gap-4">This wall is about {ownWidth} cm wide<input type="range" min="120" max="800" step="10" value={ownWidth} onChange={(e) => setOwnWidth(Number(e.target.value))} className="min-w-32 flex-1 accent-clay" /></label><button type="button" className="link" onClick={() => setOwn(null)}>Back to this room</button></div>
            ) : <p className="flex flex-wrap items-center gap-x-4 text-stone"><button type="button" className="link text-ink" onClick={() => file.current?.click()}>Try it on your own wall</button>Your picture stays on your device.</p>}
            {problem && <p role="alert" className="text-[#a3321a]">{problem}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <button type="button" className="flex min-h-13 items-center gap-4 bg-ink px-7 font-medium text-bone transition-colors duration-300 hover:bg-fern" onClick={() => { setEnquiry({ photos: [photo.id], print: `${label}, ${frame.name.toLowerCase()}` }); goTo('contact'); }}>Ask about this print <ArrowRight /></button>
            <p className="font-display text-xl">{size.price || 'Price on request'}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
