import { photos } from '@/data/photos';
import { site } from '@/data/site';
import { places } from '@/data/locations';
import { onDraft } from './preview';
import type { Photo, Place } from '@/data/types';

const photoMap = new Map(photos.map((p) => [p.id, p]));
const placeMap = new Map(places.map((p) => [p.id, p]));

/** Every photograph visitors can browse. */
export const gallery = photos.filter((p) => !p.unlisted);
onDraft(() => {
  photoMap.clear(); photos.forEach((p) => photoMap.set(p.id, p));
  placeMap.clear(); places.forEach((p) => placeMap.set(p.id, p));
  gallery.splice(0, gallery.length, ...photos.filter((p) => !p.unlisted));
});
export const findPhoto = (id: string): Photo | undefined => photoMap.get(id);
/** Looks up several photographs and drops ids that no longer exist. */
export const findPhotos = (ids: string[]): Photo[] => ids.map(findPhoto).filter((p): p is Photo => !!p);
/** Photographs offered as prints. */
export const printable = () => (site.prints.photos.length ? findPhotos(site.prints.photos) : gallery);
export const hasWall = () => site.prints.sizes.length > 0 && site.prints.frames.length > 0 && site.prints.walls.length > 0 && printable().length > 0;
export const isPrint = (p: Photo) => hasWall() && printable().includes(p);
export const placeOf = (photo: Photo): Place | undefined => placeMap.get(photo.location);
export const findPlace = (id: string): Place | undefined => placeMap.get(id);
export const placeLabel = (place?: Place) => (place ? `${place.name}, ${place.country}` : '');
export const photosAt = (placeId: string) => gallery.filter((p) => p.location === placeId);
export const photosOf = (slug: string) => gallery.filter((p) => p.species === slug);

export function coordinates({ lat, lon }: Place) {
  const f = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(2)}° ${v >= 0 ? pos : neg}`;
  return `${f(lat, 'N', 'S')}, ${f(lon, 'E', 'W')}`;
}
