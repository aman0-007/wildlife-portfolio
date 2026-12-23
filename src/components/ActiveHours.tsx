import type { Species } from '@/data/types';

/** One day, midnight to midnight, with the hours when the animal is most active. */
export function ActiveHours({ species }: { species: Species }) {
  return (
    <div role="img" aria-label={`Most active: ${species.activeLabel}`}>
      <div className="relative h-1.5 bg-current/20">
        {species.active.map(([a, b]) => <span key={a} className="absolute inset-y-0" style={{ left: `${(a / 24) * 100}%`, width: `${((b - a) / 24) * 100}%`, background: species.accent }} />)}
      </div>
      <div className="mt-1.5 flex justify-between text-[0.8125rem] opacity-80"><span>Midnight</span><span>Noon</span><span>Midnight</span></div>
    </div>
  );
}
