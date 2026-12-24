import type { Content } from '../data/types';

/**
 * The control room shows the site with unpublished changes, in two ways:
 *   - inside its own frame, where a click on anything edits it (`editing`)
 *   - in a separate tab opened with ?preview, which only this browser can see
 */
export const PREVIEW_KEY = 'wildlife-preview';
export const FRAME_NAME = 'wildlife-edit';
const FLAG = 'wildlife-previewing';
export interface PreviewData { content: Content; images: Record<string, { url: string; w: number; h: number }> }
declare global { interface Window { __wildlifeDraft?: PreviewData } }

const framed = typeof window !== 'undefined' && window.name === FRAME_NAME && window.parent !== window;

function read(): PreviewData | null {
  if (typeof window === 'undefined') return null;
  try {
    // The arrays are updated in place later, so they must not be the control room's own
    if (framed) return structuredClone(window.parent.__wildlifeDraft ?? null);
    if (/\/admin\/?$/.test(location.pathname + location.hash)) { sessionStorage.removeItem(FLAG); return null; }
    if (new URLSearchParams(location.search).has('preview')) sessionStorage.setItem(FLAG, '1');
    if (!sessionStorage.getItem(FLAG)) return null;
    return JSON.parse(localStorage.getItem(PREVIEW_KEY) ?? 'null');
  } catch { return null; }
}
export const preview = read();
/** True inside the control room's frame. */
export const editing = framed && !!preview;
export const pick = <K extends keyof Content>(key: K, published: unknown) => preview?.content[key] ?? (published as Content[K]);
export function leavePreview() { sessionStorage.removeItem(FLAG); location.href = location.pathname; }

/** Marks what a click edits: a section of the content, and an entry or field in it. */
export const edit = (section: keyof Content, key: string | number): object => (editing ? { 'data-edit': `${section}:${key}` } : {});

let version = 0;
const rebuild = new Set<() => void>();
const listeners = new Set<() => void>();
/** For lookup tables that are derived from the content. */
export const onDraft = (fn: () => void) => { rebuild.add(fn); };
export const draftVersion = () => version;
export const watchDraft = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export function applyDraft(next: PreviewData) {
  if (!preview) return;
  for (const key of Object.keys(next.content) as (keyof Content)[]) {
    const now = preview.content[key] as unknown;
    if (Array.isArray(now)) now.splice(0, now.length, ...(next.content[key] as unknown[]));
    else if (now) Object.assign(now as object, next.content[key]);
  }
  preview.images = next.images;
  version++;
  rebuild.forEach((fn) => fn());
  listeners.forEach((fn) => fn());
}
