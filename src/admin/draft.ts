import type { Content } from '@/data/types';

export interface Upload { blob: Blob; w: number; h: number; url: string }
export interface Draft { content: Content; images: [string, Omit<Upload, 'url'>][] }

/** Shrinks a photograph for the web. Redrawing it also drops hidden data, such as GPS positions. */
export async function readImage(file: File): Promise<Upload> {
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch {
    throw new Error(`“${file.name}” could not be opened. Save it as JPG, PNG or WebP first.`);
  }
  const k = Math.min(1, 2600 / bitmap.width, 3400 / bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
  if (!blob) throw new Error(`“${file.name}” is too large for this browser.`);
  return { blob, w: canvas.width, h: canvas.height, url: URL.createObjectURL(blob) };
}

export const slugify = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export function freeId(name: string, taken: string[]) {
  const base = slugify(name) || 'entry';
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return id;
}
export const imageName = (id: string) => `${id}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

// Unpublished work survives a closed tab, photographs included
function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('wildlife-admin', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('draft');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('draft', mode);
      const req = run(tx.objectStore('draft'));
      tx.oncomplete = () => { open.result.close(); resolve(req.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error); };
    };
  });
}
export const saveDraft = (d: Draft) => store('readwrite', (s) => s.put(d, 'draft')).catch(() => undefined);
export const loadDraft = () => store<Draft | undefined>('readonly', (s) => s.get('draft')).catch(() => undefined);
export const clearDraft = () => store('readwrite', (s) => s.delete('draft')).catch(() => undefined);
