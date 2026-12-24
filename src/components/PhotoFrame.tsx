import { useState, type CSSProperties } from 'react';
import type { Photo } from '@/data/types';
import { edit } from '@/lib/preview';
import { imageFor } from '@/lib/image';

interface Props {
  photo: Photo;
  /** The `sizes` hint: how wide the photograph is shown. */
  sizes: string;
  className?: string;
  /** Width / height. Defaults to the photograph's own shape. `null` lets the parent decide. */
  ratio?: number | null;
  priority?: boolean;
  /** Leave the alt text out where a caption or label already names the photograph. */
  decorative?: boolean;
  /** What a click edits in the control room, if not the photograph itself. */
  editAs?: object;
}

/** A photograph with blur-up loading, responsive sources and an error state. */
export function PhotoFrame({ photo, sizes, className = '', ratio, priority, decorative, editAs }: Props) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const image = imageFor(photo);
  const style: CSSProperties = {
    backgroundColor: image.color,
    backgroundImage: image.blur && state === 'loading' ? `url(${image.blur})` : undefined,
    aspectRatio: ratio === null ? undefined : (ratio ?? image.ratio),
  };
  return (
    <div className={`photo ${className}`} data-state={state} style={style} {...(editAs ?? edit('photos', photo.id))}>
      {state === 'error' ? (
        <p className="absolute inset-0 grid place-content-center bg-moss p-4 text-center text-sm text-bone">
          {photo.title} could not be loaded.
        </p>
      ) : (
        <img
          ref={(el) => { if (el?.complete && el.naturalWidth && state === 'loading') setState('ready'); }}
          src={image.src} srcSet={image.srcSet} sizes={sizes}
          alt={decorative ? '' : photo.alt}
          loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async"
          style={{ objectPosition: photo.focus }}
          onLoad={() => setState('ready')} onError={() => setState('error')}
          draggable={false}
        />
      )}
    </div>
  );
}
