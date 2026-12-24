import type { Species } from '@/data/types';

export const STATUS = { LC: 'Least concern', NT: 'Near threatened', VU: 'Vulnerable', EN: 'Endangered', CR: 'Critically endangered' } as const;

/** Where a species stands on the IUCN Red List, from least concern to critically endangered. */
export function Status({ species }: { species: Species }) {
  if (!species.status) return null;
  const steps = Object.keys(STATUS), at = steps.indexOf(species.status);
  return (
    <div>
      <dt className="opacity-80">On the IUCN Red List</dt>
      <dd>
        <span className="font-display text-2xl">{STATUS[species.status]}</span>
        <span aria-hidden className="mt-2 grid grid-cols-5 gap-1">{steps.map((s, i) => <span key={s} className={`h-1.5 ${i === at ? '' : 'bg-current/20'}`} style={i === at ? { background: species.accent } : undefined} />)}</span>
        <span aria-hidden className="mt-1.5 flex justify-between text-[0.8125rem] opacity-80"><span>Least concern</span><span>Critically endangered</span></span>
        {species.statusNote && <span className="mt-3 block">{species.statusNote}</span>}
      </dd>
    </div>
  );
}
