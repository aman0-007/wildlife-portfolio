import type { Photo } from '@/data/types';
import { preview } from './preview';
import generated from '@/data/generated-photo-meta.json';

type Meta = Record<string, { w: number; h: number; color: string; blur: string; widths: number[] } | undefined>;
const meta = generated as Meta;

export interface ImageSource {
  src: string;
  srcSet?: string;
  ratio: number;
  color: string;
  blur?: string;
  full: string;
}

/** True once the photograph has been prepared for this build. */
export const isPrepared = (photo: Photo) => !!meta[photo.image ?? photo.id];

/** Local responsive files if `npm run photos` has prepared them, else the remote source. */
export function imageFor(photo: Photo): ImageSource {
  const key = photo.image ?? photo.id;
  const draft = preview?.images[key];
  if (draft) return { src: draft.url, full: draft.url, ratio: draft.w / draft.h, color: '#2a3129' };
  const m = meta[key];
  if (m) {
    const url = (w: number) => `${import.meta.env.BASE_URL}photos/${key}-${w}.webp`;
    return {
      src: url(m.widths[Math.min(1, m.widths.length - 1)]),
      srcSet: m.widths.map((w) => `${url(w)} ${w}w`).join(', '),
      full: url(m.widths.at(-1)!),
      ratio: m.w / m.h, color: m.color, blur: m.blur,
    };
  }
  const remote = photo.source ?? '';
  if (remote.includes('images.unsplash.com')) {
    const url = (w: number) => `${remote}?w=${w}&q=75&auto=format&fit=max`;
    return {
      src: url(960), full: url(2400), ratio: 1.5, color: '#2a3129',
      srcSet: [480, 960, 1600, 2400].map((w) => `${url(w)} ${w}w`).join(', '),
    };
  }
  return { src: remote, full: remote, ratio: 1.5, color: '#2a3129' };
}
