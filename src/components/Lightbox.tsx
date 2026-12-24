import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { Photo } from '@/data/types';
import { site } from '@/data/site';
import { isPrint, placeLabel, placeOf } from '@/lib/content';
import { imageFor } from '@/lib/image';
import { useExhibition } from './Exhibition';
import { ArrowLeft, ArrowRight, Close, Pause, Play } from './Icons';

interface Props { /** What had the focus when the photograph was opened. */ opener: RefObject<HTMLElement | null>; photos: Photo[]; index: number; onMove: (index: number) => void; onClose: () => void }

const slide = {
  enter: (d: number) => ({ opacity: 0, x: d * 70 }),
  rest: { opacity: 1, x: 0 },
  exit: (d: number) => ({ opacity: 0, x: d * -70 }),
};

export function Lightbox({ photos, index, opener, onMove, onClose }: Props) {
  const { goTo, setPlace, setEnquiry, setHung, shortlist, toggleShort } = useExhibition();
  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [shared, setShared] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const [direction, setDirection] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const photo = photos[index];
  const place = placeOf(photo);
  const image = imageFor(photo);

  const step = useCallback((d: number) => {
    if (photos.length < 2) return;
    setDirection(d);
    setZoom(false);
    setShared('');
    onMove((index + d + photos.length) % photos.length);
  }, [index, onMove, photos.length]);

  // A slideshow fills the screen where the browser allows it, and ends when that does
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => step(1), 5000);
    return () => clearTimeout(t);
  }, [playing, step]);
  useEffect(() => {
    const ended = () => { if (!document.fullscreenElement) setPlaying(false); };
    document.addEventListener('fullscreenchange', ended);
    return () => { document.removeEventListener('fullscreenchange', ended); if (document.fullscreenElement) void document.exitFullscreen(); };
  }, []);
  const play = () => {
    setZoom(false);
    setPlaying(!playing);
    if (playing) { if (document.fullscreenElement) void document.exitFullscreen(); }
    else box.current?.requestFullscreen?.().catch(() => undefined);
  };
  async function share() {
    const url = new URL(import.meta.env.VITE_ROUTER === 'hash' ? `#/photo/${photo.id}` : `${import.meta.env.BASE_URL}photo/${photo.id}`, location.href).href;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: photo.title, url });
      else { await navigator.clipboard.writeText(url); setShared('Link copied'); }
    } catch (e) { if ((e as Error).name !== 'AbortError') setShared('Could not copy'); }
  }

  // Give focus back to whatever opened the lightbox
  useEffect(() => {
    box.current?.focus();
    return () => { setTimeout(() => { if (opener.current?.isConnected) opener.current.focus({ preventScroll: true }); opener.current = null; }); };
  }, [opener]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { if (zoom) setZoom(false); else onClose(); }
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Tab') {
        const items = box.current!.querySelectorAll<HTMLElement>('button, a[href]');
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, step, zoom]);

  // Have the neighbours ready
  useEffect(() => {
    for (const d of [1, -1]) {
      const { src, srcSet } = imageFor(photos[(index + d + photos.length) % photos.length]);
      const img = new Image();
      img.sizes = '100vw';
      if (srcSet) img.srcset = srcSet;
      img.src = src;
    }
  }, [index, photos]);

  const leave = (then: () => void) => { onClose(); setTimeout(then, 140); };

  return createPortal(
    <motion.div ref={box} role="dialog" aria-modal="true" aria-label={`Photograph: ${photo.title}`} tabIndex={-1}
      className="fixed inset-0 z-[90] flex flex-col bg-[#0c0e0b] text-bone outline-none"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <div className="flex items-center justify-between px-3 py-1 sm:px-6">
        <p className="pl-2 text-sm text-ash" aria-live="polite">{index + 1} of {photos.length}</p>
        <div className="flex">
          {photos.length > 1 && <button type="button" onClick={play} className="flex min-h-12 items-center gap-2.5 px-3 text-sm transition-colors hover:text-lichen">{playing ? <Pause /> : <Play />}{playing ? 'Stop' : 'Slideshow'}</button>}
          <button type="button" onClick={onClose} aria-label="Close photograph" className="grid size-12 place-items-center transition-colors hover:text-lichen"><Close /></button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence custom={direction} initial={false}>
          <motion.div key={photo.id} custom={direction} variants={slide} initial="enter" animate="rest" exit="exit"
            transition={{ duration: 0.55, ease: [0.22, 0.8, 0.24, 1] }}
            className="absolute inset-0 grid touch-pan-y place-items-center px-0 sm:px-20"
            drag={photos.length > 1 ? 'x' : false} dragSnapToOrigin dragElastic={0.5} dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 70 || Math.abs(i.velocity.x) > 500) step(i.offset.x < 0 ? 1 : -1); }}>
            {failed === photo.id ? <p>This photograph could not be loaded.</p> : (
              <motion.img src={image.src} srcSet={image.srcSet} sizes="100vw" alt={photo.alt} draggable={false} onTap={() => setZoom(true)}
                initial={{ scale: 0.965 }} animate={{ scale: 1 }} transition={{ duration: 0.8, ease: [0.22, 0.8, 0.24, 1] }}
                onError={() => setFailed(photo.id)}
                style={{ aspectRatio: image.ratio, backgroundImage: image.blur && `url(${image.blur})`, backgroundSize: 'cover', maxHeight: '100%', maxWidth: '100%', height: image.ratio < 1 ? '100%' : undefined, width: image.ratio >= 1 ? 'auto' : undefined }}
                className="absolute inset-0 m-auto cursor-zoom-in object-contain" />
            )}
          </motion.div>
        </AnimatePresence>
        {zoom && <Zoomed src={image.full} ratio={image.ratio} alt={photo.alt} onClose={() => setZoom(false)} />}
        {photos.length > 1 && !zoom && (
          <>
            <button type="button" onClick={() => step(-1)} aria-label="Previous photograph" className="absolute left-0 top-1/2 hidden h-40 w-20 -translate-y-1/2 place-items-center transition-colors hover:text-lichen sm:grid"><ArrowLeft /></button>
            <button type="button" onClick={() => step(1)} aria-label="Next photograph" className="absolute right-0 top-1/2 hidden h-40 w-20 -translate-y-1/2 place-items-center transition-colors hover:text-lichen sm:grid"><ArrowRight /></button>
          </>
        )}
      </div>

      <div className={`${playing ? 'hidden' : 'grid'} gap-x-12 gap-y-1 px-5 pb-4 pt-4 sm:px-8 sm:pb-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto]`}>
        <div>
          <h2 className="text-2xl sm:text-[1.75rem]">{photo.title}</h2>
          <p className="mt-1 text-sm text-ash">{photo.subject}{photo.latin && <>, <i className="font-display text-[1.08em]">{photo.latin}</i></>}</p>
        </div>
        <div className="text-[0.95rem] leading-relaxed">
          <p className="max-w-[60ch]">{photo.description}</p>
          <p className="mt-1 text-sm text-ash">
            {placeLabel(place)}, {photo.year}{photo.exif && <span className="hidden sm:inline">. {photo.exif}</span>}
            {photo.credit && site.showSampleCredits && <>. <a className="underline underline-offset-2 hover:text-bone" href={photo.credit.url} target="_blank" rel="noreferrer">Sample photo by {photo.credit.name}</a></>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 whitespace-nowrap text-sm md:grid md:grid-cols-[auto_auto] md:content-start md:justify-items-start md:gap-x-8">
          {place && <button type="button" className="link" onClick={() => leave(() => { setPlace(place.id); goTo('map'); })}>Find on the map</button>}
          <button type="button" className="link" onClick={() => leave(() => { setEnquiry({ photos: [photo.id] }); goTo('contact'); })}>License this photo</button>
          {isPrint(photo) && <button type="button" className="link" onClick={() => leave(() => { setHung(photo.id); goTo('wall'); })}>See it on a wall</button>}
          <button type="button" className="link" aria-pressed={shortlist.includes(photo.id)} onClick={() => toggleShort(photo.id)}>{shortlist.includes(photo.id) ? 'On your shortlist' : 'Add to shortlist'}</button>
          <button type="button" className="link" onClick={() => void share()}><span aria-live="polite">{shared || 'Share'}</span></button>
          {photos.length > 1 && (
            <span className="ml-auto flex sm:hidden">
              <button type="button" onClick={() => step(-1)} aria-label="Previous photograph" className="grid size-11 place-items-center"><ArrowLeft /></button>
              <button type="button" onClick={() => step(1)} aria-label="Next photograph" className="grid size-11 place-items-center"><ArrowRight /></button>
            </span>
          )}
        </div>
      </div>
    </motion.div>,
    document.body,
  );
}

/** The photograph at more than twice its fitted size. The pointer, or a finger, moves across it. */
function Zoomed({ src, ratio, alt, onClose }: { src: string; ratio: number; alt: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current!;
    setWidth(Math.min(el.clientWidth, el.clientHeight * ratio) * 2.4);
    requestAnimationFrame(() => { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; el.scrollTop = (el.scrollHeight - el.clientHeight) / 2; });
  }, [ratio]);
  return (
    <motion.div ref={ref} data-lenis-prevent className="absolute inset-0 z-10 cursor-zoom-out overflow-auto bg-[#0c0e0b] [scrollbar-width:none]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const el = ref.current!, r = el.getBoundingClientRect();
        el.scrollLeft = ((e.clientX - r.left) / r.width) * (el.scrollWidth - el.clientWidth);
        el.scrollTop = ((e.clientY - r.top) / r.height) * (el.scrollHeight - el.clientHeight);
      }}>
      <img src={src} alt={alt} draggable={false} className="mx-auto block max-w-none" style={{ width, aspectRatio: ratio }} />
    </motion.div>
  );
}
