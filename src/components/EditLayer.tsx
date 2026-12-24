import { useEffect, useRef } from 'react';
import { applyDraft } from '@/lib/preview';

const NAMES: Record<string, string> = { photos: 'Edit photograph', stories: 'Edit story', species: 'Edit species room', locations: 'Edit location', achievements: 'Edit achievement', categories: 'Edit category', trips: 'Edit trip', site: 'Edit' };

/** What a click at this point edits. Links and buttons that are nearer keep working. */
function targetAt(x: number, y: number) {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-edit], a, button, input, select, textarea, label');
  return el?.dataset.edit ? el : null;
}

/** Inside the control room's frame: outlines what can be edited, and reports clicks on it. */
export default function EditLayer() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tell = (m: object) => window.parent.postMessage(m, location.origin);
    let x = -1, y = -1;
    const draw = () => {
      const el = targetAt(x, y), b = box.current!;
      b.style.opacity = el ? '1' : '0';
      document.documentElement.style.cursor = el ? 'pointer' : '';
      if (!el) return;
      const r = el.getBoundingClientRect();
      const top = Math.max(3, r.top - 4), left = Math.max(3, r.left - 4);
      Object.assign(b.style, { top: `${top}px`, left: `${left}px`, width: `${Math.min(innerWidth - 3, r.right + 4) - left}px`, height: `${Math.min(innerHeight - 3, r.bottom + 4) - top}px` });
      (b.firstChild as HTMLElement).textContent = NAMES[el.dataset.edit!.split(':')[0]];
    };
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; draw(); };
    const out = () => { x = y = -1; draw(); };
    const click = (e: MouseEvent) => {
      const el = e.detail ? targetAt(e.clientX, e.clientY) : (e.target as HTMLElement).closest<HTMLElement>('[data-edit]');
      if (!el) return;
      e.preventDefault(); e.stopPropagation();
      tell({ type: 'edit', target: el.dataset.edit });
    };
    const hear = (e: MessageEvent) => { if (e.origin === location.origin && e.source === window.parent && e.data?.type === 'draft') { applyDraft(e.data.draft); requestAnimationFrame(draw); } };
    addEventListener('pointermove', move); addEventListener('scroll', draw, { passive: true });
    document.addEventListener('pointerleave', out);
    document.addEventListener('click', click, true); addEventListener('message', hear);
    tell({ type: 'ready' });
    return () => { removeEventListener('pointermove', move); removeEventListener('scroll', draw); document.removeEventListener('pointerleave', out); document.removeEventListener('click', click, true); removeEventListener('message', hear); };
  }, []);
  return (
    <div ref={box} aria-hidden className="pointer-events-none fixed z-[100] opacity-0 outline-2 outline-[#e8923f] transition-opacity duration-150">
      <span className="absolute left-0 top-0 whitespace-nowrap bg-[#e8923f] px-2.5 py-1 text-sm font-medium text-ink" />
    </div>
  );
}
