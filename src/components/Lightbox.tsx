import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { Photo } from '@/data/types';
import { site } from '@/data/site';
import { placeLabel, placeOf } from '@/lib/content';
import { imageFor } from '@/lib/image';
import { useExhibition } from './Exhibition';
import { ArrowLeft, ArrowRight, Close } from './Icons';

interface Props { photos: Photo[]; index: number; onMove: (index: number) => void; onClose: () => void }

const slide = {
  enter: (d: number) => ({ opacity: 0, x: d * 70 }),
  rest: { opacity: 1, x: 0 },
  exit: (d: number) => ({ opacity: 0, x: d * -70 }),
};

export function Lightbox({ photos, index, onMove, onClose }: Props) {
  const { goTo, setPlace, setLicence } = useExhibition();
  const box = useRef<HTMLDivElement>(null);
  const [direction, setDirection] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const photo = photos[index];
  const place = placeOf(photo);
  const image = imageFor(photo);

  const step = useCallback((d: number) => {
    if (photos.length < 2) return;
    setDirection(d);
    onMove((index + d + photos.length) % photos.length);
  }, [index, onMove, photos.length]);

  // Give focus back to whatever opened the lightbox
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    box.current?.focus();
    return () => { setTimeout(() => opener?.isConnected && opener.focus({ preventScroll: true })); };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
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
  }, [onClose, step]);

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

  const leave = (then: () => void) => { onClose(); setTimeout(then, 80); };

  return createPortal(
    <motion.div ref={box} role="dialog" aria-modal="true" aria-label={`Photograph: ${photo.title}`} tabIndex={-1}
      className="fixed inset-0 z-[90] flex flex-col bg-[#0c0e0b] text-bone outline-none"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <div className="flex items-center justify-between px-3 py-1 sm:px-6">
        <p className="pl-2 text-sm text-ash" aria-live="polite">{index + 1} of {photos.length}</p>
        <button type="button" onClick={onClose} aria-label="Close photograph" className="grid size-12 place-items-center transition-colors hover:text-lichen"><Close /></button>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence custom={direction} initial={false}>
          <motion.div key={photo.id} custom={direction} variants={slide} initial="enter" animate="rest" exit="exit"
            transition={{ duration: 0.55, ease: [0.22, 0.8, 0.24, 1] }}
            className="absolute inset-0 grid touch-pan-y place-items-center px-0 sm:px-20"
            drag={photos.length > 1 ? 'x' : false} dragSnapToOrigin dragElastic={0.5} dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 70 || Math.abs(i.velocity.x) > 500) step(i.offset.x < 0 ? 1 : -1); }}>
            {failed === photo.id ? <p>This photograph could not be loaded.</p> : (
              <motion.img src={image.src} srcSet={image.srcSet} sizes="100vw" alt={photo.alt} draggable={false}
                initial={{ scale: 0.965 }} animate={{ scale: 1 }} transition={{ duration: 0.8, ease: [0.22, 0.8, 0.24, 1] }}
                onError={() => setFailed(photo.id)}
                style={{ aspectRatio: image.ratio, backgroundImage: image.blur && `url(${image.blur})`, backgroundSize: 'cover', maxHeight: '100%', maxWidth: '100%', height: image.ratio < 1 ? '100%' : undefined, width: image.ratio >= 1 ? 'auto' : undefined }}
                className="absolute inset-0 m-auto object-contain" />
            )}
          </motion.div>
        </AnimatePresence>
        {photos.length > 1 && (
          <>
            <button type="button" onClick={() => step(-1)} aria-label="Previous photograph" className="absolute left-0 top-1/2 hidden h-40 w-20 -translate-y-1/2 place-items-center transition-colors hover:text-lichen sm:grid"><ArrowLeft /></button>
            <button type="button" onClick={() => step(1)} aria-label="Next photograph" className="absolute right-0 top-1/2 hidden h-40 w-20 -translate-y-1/2 place-items-center transition-colors hover:text-lichen sm:grid"><ArrowRight /></button>
          </>
        )}
      </div>

      <div className="grid gap-x-12 gap-y-1 px-5 pb-4 pt-4 sm:px-8 sm:pb-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto]">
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
        <div className="flex items-center gap-4 whitespace-nowrap text-sm md:flex-col md:items-start md:gap-0">
          {place && <button type="button" className="link" onClick={() => leave(() => { setPlace(place.id); goTo('map'); })}>Find on the map</button>}
          <button type="button" className="link" onClick={() => leave(() => { setLicence(photo.id); goTo('contact'); })}>License this photo</button>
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
