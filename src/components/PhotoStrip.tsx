import { useRef } from 'react';
import type { Photo } from '@/data/types';
import { imageFor } from '@/lib/image';
import { ArrowLeft, ArrowRight } from './Icons';
import { PhotoButton } from './PhotoButton';

/** A sideways row of photographs at one height, moved by swipe, arrow keys or buttons. */
export function PhotoStrip({ photos, height, label, caption = false, className = '' }: { photos: Photo[]; height: string; label: string; caption?: boolean; className?: string }) {
  const row = useRef<HTMLDivElement>(null);
  const move = (d: number) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.7, behavior: 'smooth' });
  return (
    <div className={className}>
      <div ref={row} role="group" aria-label={label} className="scroller flex gap-3"
        onKeyDown={(e) => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}>
        {photos.map((p) => (
          <div key={p.id} style={{ width: `min(calc(${height} * ${imageFor(p).ratio.toFixed(3)}), 86vw)` }}>
            <PhotoButton photo={p} set={photos} sizes="60vw" caption={caption} />
          </div>
        ))}
      </div>
      {photos.length > 2 && (
        <div className="mt-1 flex">
          <button type="button" onClick={() => move(-1)} aria-label={`Scroll ${label} back`} className="-ml-3 grid size-11 place-items-center opacity-70 hover:opacity-100"><ArrowLeft /></button>
          <button type="button" onClick={() => move(1)} aria-label={`Scroll ${label} forward`} className="grid size-11 place-items-center opacity-70 hover:opacity-100"><ArrowRight /></button>
        </div>
      )}
    </div>
  );
}
