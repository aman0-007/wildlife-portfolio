import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Lenis from 'lenis';
import { useLocation, useNavigate } from 'react-router';
import { AnimatePresence } from 'framer-motion';
import type { Photo } from '@/data/types';
import { useMedia } from '@/hooks';
import { Lightbox } from './Lightbox';

export type SectionId = 'top' | 'work' | 'wild' | 'stories' | 'about' | 'map' | 'recognition' | 'contact';

interface Exhibition {
  /** Opens the lightbox on photos[index]. */
  open: (photos: Photo[], index: number) => void;
  /** Scrolls to a section of the home page, going there first if needed. */
  goTo: (id: SectionId, instant?: boolean) => void;
  jumpTop: () => void;
  /** Place selected on the map. */
  place: string | null;
  setPlace: (id: string | null) => void;
  /** Photograph a visitor asked to license. */
  licence: string | null;
  setLicence: (id: string | null) => void;
}

const Context = createContext<Exhibition | null>(null);
export const useExhibition = () => useContext(Context)!;

export function ExhibitionProvider({ children }: { children: ReactNode }) {
  const lenis = useRef<Lenis | null>(null);
  const [box, setBox] = useState<{ photos: Photo[]; index: number } | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const [licence, setLicence] = useState<string | null>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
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
  const open = useCallback((photos: Photo[], index: number) => setBox({ photos, index }), []);

  const value = useMemo(
    () => ({ open, goTo, jumpTop, place, setPlace, licence, setLicence }),
    [open, goTo, jumpTop, place, licence],
  );

  return (
    <Context.Provider value={value}>
      <div inert={!!box}>{children}</div>
      <AnimatePresence>
        {box && (
          <Lightbox key="lightbox" photos={box.photos} index={box.index}
            onMove={(index) => setBox((b) => b && { ...b, index })} onClose={() => setBox(null)} />
        )}
      </AnimatePresence>
    </Context.Provider>
  );
}
