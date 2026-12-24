import { Link } from 'react-router';
import { site } from '@/data/site';
import { species } from '@/data/species';
import { PhotoFrame } from '@/components/PhotoFrame';
import { Rise, Shutter } from '@/components/Reveal';
import { edit } from '@/lib/preview';
import { findPhoto } from '@/lib/content';

export function About() {
  const { about } = site;
  const portrait = findPhoto(about.portrait);
  const favourites = about.favourites.flatMap((f) => { const s = species.find((x) => x.slug === f.species); return s ? [{ ...s, why: f.note }] : []; });
  return (
    <section id="about" tabIndex={-1} data-tone="forest" aria-labelledby="about-title" className="bg-forest text-bone outline-none">
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {portrait && (
          <Shutter className="lg:sticky lg:top-0 lg:h-svh lg:self-start">
            <PhotoFrame photo={portrait} sizes="(min-width: 1024px) 42vw, 100vw" ratio={null} editAs={edit('site', 'about.portrait')} className="aspect-[4/5] lg:aspect-auto lg:h-full" />
          </Shutter>
        )}
        <div className="px-[clamp(1.125rem,5.500vw,6.500rem)] py-16 lg:py-32">
          <h2 id="about-title" className="t-lg max-w-[17ch]" {...edit('site', 'about.greeting')}>{about.greeting}</h2>
          <div className="prose-field mt-8 max-w-[36em] space-y-5" {...edit('site', 'about.bio')}>{about.bio.map((p) => <p key={p}>{p}</p>)}</div>
          <Rise className="mt-16">
            <h3 className="t-md" {...edit('site', 'headings.philosophy')}>{site.headings.philosophy}</h3>
            <div className="mt-4 max-w-[60ch] space-y-4 text-bone/85" {...edit('site', 'about.philosophy')}>{about.philosophy.map((p) => <p key={p}>{p}</p>)}</div>
          </Rise>
          <Rise className="mt-16">
            <h3 className="t-md" {...edit('site', 'headings.favourites')}>{site.headings.favourites}</h3>
            <ul className="mt-4">
              {favourites.map((s) => (
                <li key={s.slug} className="border-t border-bone/20 last:border-b">
                  <Link to={`/species/${s.slug}`} className="group grid items-baseline gap-x-6 py-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
                    <span className="font-display text-2xl transition-colors duration-300 group-hover:text-lichen">{s.name}</span>
                    <span className="text-bone/85" {...edit('site', 'about.favourites')}>{s.why}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Rise>
          <Rise className="mt-16">
            <dl className="flex flex-wrap gap-x-12 gap-y-8" {...edit('site', 'about.record')}>
              {about.record.map((r) => <div key={r.label} className="flex flex-col-reverse justify-end"><dt className="max-w-[14ch] text-[0.95rem] leading-snug text-bone/80">{r.label}</dt><dd className="font-display text-[3.4rem] leading-none text-lichen">{r.value}</dd></div>)}
            </dl>
            <p className="mt-10 max-w-[60ch] text-bone/85" {...edit('site', 'about.places')}>{about.places}</p>
          </Rise>
        </div>
      </div>
    </section>
  );
}
