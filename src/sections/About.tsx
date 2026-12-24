import { achievements } from '@/data/achievements';
import { site } from '@/data/site';
import { PhotoFrame } from '@/components/PhotoFrame';
import { Rise, Shutter } from '@/components/Reveal';
import { edit } from '@/lib/preview';
import { findPhoto } from '@/lib/content';
import { Recognition } from './Recognition';

export function About() {
  const { about } = site;
  const portrait = findPhoto(about.portrait);
  return (
    <section id="about" tabIndex={-1} data-tone="bone" aria-labelledby="about-title" className="bg-bone text-ink outline-none">
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {portrait && (
          <Shutter className="lg:sticky lg:top-0 lg:h-svh lg:self-start">
            <PhotoFrame photo={portrait} sizes="(min-width: 1024px) 42vw, 100vw" ratio={null} editAs={edit('site', 'about.portrait')} className="aspect-[4/5] lg:aspect-auto lg:h-full" />
          </Shutter>
        )}
        <div className="px-[clamp(1.125rem,5.500vw,6.500rem)] py-16 lg:py-28">
          <h2 id="about-title" className="t-lg max-w-[17ch]" {...edit('site', 'about.greeting')}>{about.greeting}</h2>
          <div className="prose-field mt-8 max-w-[36em] space-y-5" {...edit('site', 'about.bio')}>{about.bio.map((p) => <p key={p}>{p}</p>)}</div>
          <Rise className="mt-12">
            <dl className="flex flex-wrap gap-x-12 gap-y-6" {...edit('site', 'about.record')}>
              {about.record.map((r) => <div key={r.label} className="flex flex-col-reverse justify-end"><dt className="max-w-[14ch] leading-snug text-stone">{r.label}</dt><dd className="font-display text-[3.4rem] leading-none text-clay">{r.value}</dd></div>)}
            </dl>
          </Rise>
          <Rise className="mt-14">
            <h3 className="t-md" {...edit('site', 'headings.philosophy')}>{site.headings.philosophy}</h3>
            <div className="mt-4 max-w-[60ch] space-y-4" {...edit('site', 'about.philosophy')}>{about.philosophy.map((p) => <p key={p}>{p}</p>)}</div>
          </Rise>
          {achievements.length > 0 && <Recognition />}
        </div>
      </div>
    </section>
  );
}
