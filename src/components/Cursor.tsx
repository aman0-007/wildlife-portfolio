import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useMedia } from '@/hooks';

/** Over a photograph, the pointer becomes a small label. Elsewhere it stays the visitor's own. */
export function Cursor() {
  const enabled = useMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const [label, setLabel] = useState<string | null>(null);
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 700, damping: 45 }), sy = useSpring(y, { stiffness: 700, damping: 45 });

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add('has-cursor');
    const look = (t: EventTarget | null) => setLabel(t instanceof Element ? (t.closest<HTMLElement>('[data-cursor]')?.dataset.cursor ?? null) : null);
    const move = (e: PointerEvent) => { x.set(e.clientX); y.set(e.clientY); look(e.target); };
    const scroll = () => look(document.elementFromPoint(x.get(), y.get()));
    const out = () => setLabel(null);
    window.addEventListener('pointermove', move);
    window.addEventListener('scroll', scroll, { passive: true });
    document.addEventListener('pointerleave', out);
    return () => {
      document.documentElement.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', scroll);
      document.removeEventListener('pointerleave', out);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;
  return (
    <motion.div aria-hidden style={{ x: sx, y: sy }} className="pointer-events-none fixed left-0 top-0 z-[80]">
      <motion.span initial={false} animate={{ scale: label ? 1 : 0 }} transition={{ duration: 0.3, ease: [0.22, 0.8, 0.24, 1] }}
        className="-ml-9 -mt-9 grid size-18 place-items-center rounded-full bg-bone text-sm font-medium text-ink">
        {label ?? ''}
      </motion.span>
    </motion.div>
  );
}
