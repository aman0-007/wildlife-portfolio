import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Lenis from 'lenis';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { AnimatePresence } from 'framer-motion';
import type { Photo } from '@/data/types';
import { useMedia } from '@/hooks';
import { findPhoto, gallery } from '@/lib/content';
import { Lightbox } from './Lightbox';

export type SectionId = 'top' | 'work' | 'wall' | 'wild' | 'stories' | 'day' | 'about' | 'map' | 'year' | 'recognition' | 'contact';

export interface Enquiry { photos?: string[]; /** Size and frame */ print?: string; trip?: string }

interface Exhibition {
  /** Opens the lightbox on photos[index]. */
  open: (photos: Photo[], index: number) => void;
  /** Scrolls to a section of the home page, going there first if needed. */
  goTo: (id: SectionId, instant?: boolean) => void;
  jumpTop: () => void;
  /** Place selected on the map. */
  place: string | null;
  setPlace: (id: string | null) => void;
  /** What a visitor wants to ask about. */
  enquiry: Enquiry | null;
  setEnquiry: (e: Enquiry | null) => void;
  /** Photograph to hang on the wall. */
  hung: string | null;
  setHung: (id: string | null) => void;
  /** Photographs a visitor has set aside. */
  shortlist: string[];
  toggleShort: (id: string) => void;
  scrollTo: (target: HTMLElement | number, instant?: boolean) => void;
}

const SHORTLIST = 'wildlife-shortlist';
function readShortlist(): string[] {
  try { const v = JSON.parse(localStorage.getItem(SHORTLIST) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

const Context = createContext<Exhibition | null>(null);
export const useExhibition = () => useContext(Context)!;

export function ExhibitionProvider({ children }: { children: ReactNode }) {
  const lenis = useRef<Lenis | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [hung, setHung] = useState<string | null>(null);
  const [shortlist, setShortlist] = useState<string[]>(readShortlist);
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  // The open photograph is part of the address, so it can be shared and the back button closes it
  const [query] = useSearchParams();
  const id = query.get('photo');
  const set = useRef<Photo[]>([]);
  const pushed = useRef(false);
  const opener = useRef<HTMLElement | null>(null);
  const shown = id ? findPhoto(id) : undefined;
  const photos = !shown ? [] : set.current.includes(shown) ? set.current : gallery.includes(shown) ? gallery : [shown];
  const box = !!shown;
  const reduced = useMedia('(prefers-reduced-motion: reduce)');

  useEffect(() => {
    if (reduced) return;
    const l = new Lenis({ autoRaf: true, lerp: 0.115 });
    lenis.current = l;
    return () => { l.destroy(); lenis.current = null; };
  }, [reduced]);

  useEffect(() => {
    if (!box) return;
    lenis.current?.stop();
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = ''; lenis.current?.start(); };
  }, [box]);

  const scrollTo = useCallback((target: HTMLElement | number, instant?: boolean) => {
    if (lenis.current) {
      lenis.current.resize();
      lenis.current.scrollTo(target, { immediate: instant, duration: 1.3, force: true });
    }
    else window.scrollTo({ top: typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY });
  }, []);

  const goTo = useCallback((id: SectionId, instant?: boolean) => {
    if (pathname !== '/') { navigate('/', { state: { section: id } }); return; }
    const el = document.getElementById(id);
    if (!el) return;
    scrollTo(id === 'top' ? 0 : el, instant);
    el.focus({ preventScroll: true });
  }, [navigate, pathname, scrollTo]);

  const jumpTop = useCallback(() => scrollTo(0, true), [scrollTo]);
  const show = useCallback((photo: Photo | null, replace: boolean) => {
    const q = new URLSearchParams(window.location.hash ? '' : window.location.search);
    if (photo) q.set('photo', photo.id); else q.delete('photo');
    navigate({ search: q.toString() }, { replace, state });
  }, [navigate, state]);
  const open = useCallback((photos: Photo[], index: number) => { opener.current = document.activeElement as HTMLElement | null; set.current = photos; pushed.current = true; show(photos[index], false); }, [show]);
  const close = useCallback(() => { if (pushed.current) { pushed.current = false; navigate(-1); } else show(null, true); }, [navigate, show]);
  const toggleShort = useCallback((id: string) => setShortlist((s) => {
    const next = s.includes(id) ? s.filter((x) => x !== id) : [...s, id];
    try { localStorage.setItem(SHORTLIST, JSON.stringify(next)); } catch { /* kept until the page closes */ }
    return next;
  }), []);

  const value = useMemo(
    () => ({ open, goTo, jumpTop, place, setPlace, enquiry, setEnquiry, hung, setHung, shortlist, toggleShort, scrollTo }),
    [open, goTo, jumpTop, place, enquiry, hung, shortlist, toggleShort, scrollTo],
  );

  return (
    <Context.Provider value={value}>
      <div inert={box}>{children}</div>
      <AnimatePresence>
        {shown && <Lightbox key="lightbox" opener={opener} photos={photos} index={photos.indexOf(shown)} onMove={(index) => show(photos[index], true)} onClose={close} />}
      </AnimatePresence>
    </Context.Provider>
  );
}
