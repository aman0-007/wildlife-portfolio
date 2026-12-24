import type { Content } from '../data/types';

/**
 * The control room can open the site with unpublished changes. It leaves them in this browser's
 * storage and opens the site with ?preview, which only this browser can see.
 */
export const PREVIEW_KEY = 'wildlife-preview';
const FLAG = 'wildlife-previewing';
export interface PreviewData { content: Content; images: Record<string, { url: string; w: number; h: number }> }

function read(): PreviewData | null {
  if (typeof window === 'undefined') return null;
  try {
    if (/\/admin\/?$/.test(location.pathname + location.hash)) { sessionStorage.removeItem(FLAG); return null; }
    if (new URLSearchParams(location.search).has('preview')) sessionStorage.setItem(FLAG, '1');
    if (!sessionStorage.getItem(FLAG)) return null;
    return JSON.parse(localStorage.getItem(PREVIEW_KEY) ?? 'null');
  } catch { return null; }
}
export const preview = read();
export const pick = <K extends keyof Content>(key: K, published: unknown) => preview?.content[key] ?? (published as Content[K]);
export function leavePreview() { sessionStorage.removeItem(FLAG); location.href = location.pathname; }
