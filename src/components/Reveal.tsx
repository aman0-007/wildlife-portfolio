import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { editing } from '@/lib/preview';

const ease = [0.22, 0.8, 0.24, 1] as const;

/** Lines that rise out of a mask, one after the other. */
export function Lines({ lines, delay = 0, onScroll }: { lines: string[]; delay?: number; onScroll?: boolean }) {
  // While somebody types, the words must not keep rising
  if (editing) return <>{lines.map((line, i) => <span key={i} className="block">{line || '…'}</span>)}</>;
  return (
    <>
      {lines.map((line, i) => (
        // The mask is what must come into view: the words are outside it until they rise
        <motion.span key={line} className="-mb-[0.14em] block overflow-hidden pb-[0.14em]" initial="below"
          {...(onScroll ? { whileInView: 'up', viewport: { once: true } } : { animate: 'up' })}>
          <motion.span className="block" variants={{ below: { y: '112%' }, up: { y: '0%' } }}
            transition={{ duration: 1.15, ease, delay: delay + i * 0.11 }}>
            {line}{' '}
          </motion.span>
        </motion.span>
      ))}
    </>
  );
}

/** Uncovers a photograph like a shutter opening. */
export function Shutter({ children, className, from = 'bottom' }: { children: ReactNode; className?: string; from?: 'bottom' | 'left' | 'right' }) {
  const hidden = { bottom: 'inset(18% 0% 0% 0%)', left: 'inset(0% 18% 0% 0%)', right: 'inset(0% 0% 0% 18%)' }[from];
  return (
    <motion.div className={className} initial={{ clipPath: hidden, opacity: 0.35 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }} transition={{ duration: 1.3, ease }}>
      {children}
    </motion.div>
  );
}

export function Rise({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -6% 0px' }} transition={{ duration: 0.9, ease, delay }}>
      {children}
    </motion.div>
  );
}
