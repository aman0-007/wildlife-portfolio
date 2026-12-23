import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { Photo } from '@/data/types';
import { imageFor } from '@/lib/image';
import { PhotoButton } from './PhotoButton';

/** Column widths relative to each other, and how far down each column starts (share of the wall). */
const WALLS = {
  wide: { columns: [5, 3.4, 4.2], drop: [0, 0.09, 0.03] },
  medium: { columns: [5, 3.7], drop: [0, 0.1] },
};
const ease = [0.22, 0.8, 0.24, 1] as const;

const Item = ({ photo, set, sizes }: { photo: Photo; set: Photo[]; sizes: string }) => (
  <motion.li initial={{ opacity: 0, y: 34 }} whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '0px 0px 6% 0px' }} transition={{ duration: 0.9, ease }}>
    <PhotoButton photo={photo} set={set} sizes={sizes} />
  </motion.li>
);

/** Hangs photographs of any shape, uncropped, on a wall of unequal columns. */
export function Masonry({ photos }: { photos: Photo[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // Measured before the first paint, so that the page has its full height when a link jumps to a section
  useLayoutEffect(() => {
    setWidth(ref.current!.clientWidth);
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);

  const wall = width >= 960 && photos.length > 2 ? WALLS.wide : WALLS.medium;
  const columns = useMemo(() => {
    const out: Photo[][] = wall.columns.map(() => []);
    const heights = wall.drop.map((d) => d * 12);
    for (const p of photos) {
      const i = heights.reduce((best, h, j) => (h < heights[best] - 0.01 ? j : best), 0);
      out[i].push(p);
      heights[i] += wall.columns[i] / imageFor(p).ratio + 0.2;
    }
    return out;
  }, [photos, wall]);

  // On a phone, landscapes take the full width and portraits hang in pairs
  const rows = useMemo(() => {
    const out: Photo[][] = [];
    let waiting: number | null = null;
    for (const p of photos) {
      if (imageFor(p).ratio >= 1) out.push([p]);
      else if (waiting === null) waiting = out.push([p]) - 1;
      else { out[waiting].push(p); waiting = null; }
    }
    return out;
  }, [photos]);

  const total = wall.columns.reduce((a, b) => a + b, 0);
  return (
    <div ref={ref}>
      {width > 0 && width < 600 && (
        <ul className="space-y-7">
          {rows.map((row) => (
            <li key={row[0].id}>
              <ul className="grid items-start gap-3" style={{ gridTemplateColumns: row.map((p) => `minmax(0,${imageFor(p).ratio}fr)`).join(' ') }}>
                {row.map((p) => <Item key={p.id} photo={p} set={photos} sizes={row.length > 1 ? '50vw' : '100vw'} />)}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {width >= 600 && (
        <div className="grid items-start gap-5 lg:gap-7" style={{ gridTemplateColumns: wall.columns.map((c) => `minmax(0,${c}fr)`).join(' ') }}>
          {columns.map((col, i) => (
            <ul key={i} className="space-y-5 lg:space-y-7" style={{ marginTop: `${wall.drop[i] * 100}%` }}>
              {col.map((p) => <Item key={p.id} photo={p} set={photos} sizes={`${Math.round((wall.columns[i] / total) * 95)}vw`} />)}
            </ul>
          ))}
        </div>
      )}
    </div>
  );
}
