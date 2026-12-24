import type { Photo } from '@/data/types';
import { placeLabel, placeOf } from '@/lib/content';
import { edit } from '@/lib/preview';
import { useExhibition } from './Exhibition';
import { PhotoFrame } from './PhotoFrame';

interface Props {
  photo: Photo;
  /** The set that the lightbox moves through. */
  set: Photo[];
  sizes: string;
  ratio?: number | null;
  caption?: boolean;
  className?: string;
  frameClass?: string;
}

/** A photograph that opens in the lightbox and names itself on hover. */
export function PhotoButton({ photo, set, sizes, ratio, caption = true, className = '', frameClass = '' }: Props) {
  const { open } = useExhibition();
  return (
    <button type="button" className={`photo-hit ${className}`} data-cursor="View" {...edit('photos', photo.id)}
      aria-label={`View ${photo.title}: ${photo.alt}`}
      onClick={() => open(set, Math.max(0, set.indexOf(photo)))}>
      <PhotoFrame photo={photo} sizes={sizes} ratio={ratio} className={frameClass} decorative />
      {caption && (
        <span className="photo-cap">
          <span className="block font-display text-xl leading-tight">{photo.title}</span>
          <span className="mt-1 block text-base leading-snug opacity-85">{photo.subject}. {placeLabel(placeOf(photo))}</span>
        </span>
      )}
    </button>
  );
}
