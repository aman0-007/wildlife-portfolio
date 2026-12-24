import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { Link, useLocation } from 'react-router';
import { achievements } from '@/data/achievements';
import { places } from '@/data/locations';
import { site } from '@/data/site';
import { species } from '@/data/species';
import { stories } from '@/data/stories';
import { hasWall } from '@/lib/content';
import { edit } from '@/lib/preview';
import { useExhibition, type SectionId } from './Exhibition';
import { Shortlist } from './Shortlist';
import { ArrowUp } from './Icons';

const all: { id: SectionId; label: string }[] = [
  { id: 'work', label: 'Photographs' },
  { id: 'wall', label: 'Prints' },
  { id: 'wild', label: 'Species' },
  { id: 'stories', label: 'Stories' },
  { id: 'about', label: 'About' },
  { id: 'map', label: 'Map' },
  { id: 'year', label: 'Calendar' },
  { id: 'recognition', label: 'Recognition' },
  { id: 'contact', label: 'Contact' },
];

/** Reads which section, and which wall colour, lies under the bar. */
function useUnderBar(pathname: string) {
  const [state, set] = useState<{ id: string; tone: string; solid: boolean }>({ id: 'top', tone: 'dark', solid: false });
  const { scrollY } = useScroll();
  const read = () => {
    let found: HTMLElement | undefined;
    document.querySelectorAll<HTMLElement>('[data-tone]').forEach((s) => {
      const r = s.getBoundingClientRect();
      if (r.top <= 40 && r.bottom > 40) found = s;
    });
    const next = { id: found?.id ?? '', tone: found?.dataset.tone ?? 'dark', solid: found?.dataset.over === undefined };
    set((s) => (s.id === next.id && s.tone === next.tone && s.solid === next.solid ? s : next));
  };
  useMotionValueEvent(scrollY, 'change', read);
  useEffect(() => { read(); const timers = [500, 1000, 1800].map((ms) => setTimeout(read, ms)); return () => timers.forEach(clearTimeout); }, [pathname]);
  return state;
}

const TONES: Record<string, string> = {
  dark: 'text-bone bg-char', forest: 'text-bone bg-forest', bone: 'text-ink bg-bone',
};

export function Nav() {
  const missing: Partial<Record<SectionId, boolean>> = { wild: !species.length, stories: !stories.length, map: !places.length, recognition: !achievements.length, wall: !hasWall(), year: !site.year.months.length };
  const items = all.filter((i) => !missing[i.id]);
  const { pathname } = useLocation();
  const { goTo } = useExhibition();
  const under = useUnderBar(pathname);
  const { scrollY, scrollYProgress } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState(false);
  const [far, setFar] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useMotionValueEvent(scrollY, 'change', (y) => {
    const before = scrollY.getPrevious() ?? 0;
    setHidden(y > before && y > innerHeight * 0.6);
    setFar(y > innerHeight * 1.4);
  });

  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    if (!menu) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(false); toggle.current?.focus(); } };
    const size = matchMedia('(min-width: 1280px)');
    const wide = () => setMenu(false);
    document.documentElement.style.overflow = 'hidden';
    addEventListener('keydown', key);
    size.addEventListener('change', wide);
    return () => { document.documentElement.style.overflow = ''; removeEventListener('keydown', key); size.removeEventListener('change', wide); };
  }, [menu]);

  const go = (id: SectionId) => { setMenu(false); setTimeout(() => goTo(id), menu ? 60 : 0); };
  const tone = menu ? 'text-bone bg-transparent' : under.solid ? TONES[under.tone] : 'text-bone bg-transparent';

  return (
    <>
      <a href="#main" className="fixed left-4 top-[-60px] z-[100] bg-bone px-4 py-3 text-ink focus:top-4"
        onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      <motion.header className={`gutter fixed inset-x-0 top-0 z-[70] flex h-16 items-center justify-between transition-colors duration-500 ${tone}`}
        initial={{ y: 0 }} animate={{ y: hidden && !menu ? '-100%' : '0%' }} transition={{ duration: 0.5, ease: [0.22, 0.8, 0.24, 1] }}
        onFocus={() => setHidden(false)}>
        <Link to="/" onClick={() => pathname === '/' && go('top')} className="flex min-h-11 items-center font-display mr-auto text-[1.45rem] leading-none" {...edit('site', 'name')}>{site.name}</Link>
        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex gap-7">
            {items.map(({ id, label }) => {
              const current = pathname === '/' ? under.id === id : (id === 'stories' && pathname.startsWith('/stories')) || (id === 'wild' && pathname.startsWith('/species'));
              return (
                <li key={id} className="relative">
                  <button type="button" onClick={() => go(id)} aria-current={current || undefined}
                    className={`min-h-11 text-[0.95rem] transition-opacity duration-300 hover:opacity-100 ${current ? '' : 'opacity-80'}`}>{label}</button>
                  {current && <motion.span layoutId="nav-mark" className="absolute inset-x-0 bottom-1.5 h-[2px] bg-current" transition={{ duration: 0.6, ease: [0.22, 0.8, 0.24, 1] }} />}
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-5 xl:ml-7 xl:empty:hidden">{!menu && <Shortlist />}</div>
        <button ref={toggle} type="button" className="-mr-2 ml-3 flex min-h-11 items-center gap-3 px-2 xl:hidden" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>
          {menu ? 'Close' : 'Menu'}
          <span aria-hidden className="relative block h-2.5 w-6">
            <span className={`absolute inset-x-0 top-0 h-px bg-current transition-transform duration-500 ${menu ? 'translate-y-[5px] rotate-45' : ''}`} />
            <span className={`absolute inset-x-0 bottom-0 h-px bg-current transition-transform duration-500 ${menu ? '-translate-y-[4px] -rotate-45' : ''}`} />
          </span>
        </button>
      </motion.header>

      <AnimatePresence>
        {menu && (
          <motion.nav id="menu" aria-label="Menu" className="gutter fixed inset-0 z-[65] flex flex-col justify-between overflow-y-auto bg-forest pb-8 pt-24 text-bone xl:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: [0.7, 0, 0.2, 1] }}>
            <ul>
              {items.map(({ id, label }, i) => (
                <motion.li key={id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 + i * 0.04, duration: 0.5 }}>
                  <button type="button" onClick={() => go(id)} className="block w-full py-1.5 text-left font-display text-[clamp(1.9rem,5.2svh,2.5rem)] leading-tight">{label}</button>
                </motion.li>
              ))}
            </ul>
            <p className="mt-10 text-ash">{site.contact.email}</p>
          </motion.nav>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {far && !menu && (
          <motion.button type="button" aria-label="Back to top" onClick={() => (pathname === '/' ? goTo('top') : window.scrollTo({ top: 0, behavior: 'smooth' }))}
            className="fixed bottom-5 right-5 z-[60] grid size-12 place-items-center rounded-full bg-char text-bone"
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}>
            <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" fill="none" aria-hidden>
              <circle cx="24" cy="24" r="23" stroke="currentColor" strokeOpacity="0.25" />
              <motion.circle cx="24" cy="24" r="23" stroke="var(--color-lichen)" strokeWidth="1.6" style={{ pathLength: scrollYProgress }} />
            </svg>
            <ArrowUp />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
