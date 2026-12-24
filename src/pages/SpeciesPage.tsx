import type { CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { Link, useParams } from 'react-router';
import { site } from '@/data/site';
import { species } from '@/data/species';
import type { Photo, Species } from '@/data/types';
import { ActiveHours } from '@/components/ActiveHours';
import { ArrowLeft, ArrowRight } from '@/components/Icons';
import { PhotoButton } from '@/components/PhotoButton';
import { PhotoFrame } from '@/components/PhotoFrame';
import { PhotoStrip } from '@/components/PhotoStrip';
import { Lines, Rise, Shutter } from '@/components/Reveal';
import { Empty, Missing } from '@/components/States';
import { Status } from '@/components/Status';
import { useSeo } from '@/hooks';
import { imageFor } from '@/lib/image';
import { edit } from '@/lib/preview';
import { findPhoto, photosOf } from '@/lib/content';

/** One long row at eye level. */
const Frieze = ({ photos, name }: { photos: Photo[]; name: string }) => (
  <PhotoStrip photos={photos} height="clamp(18rem, 68vh, 42rem)" label={`${name} photographs`} caption className="pl-[clamp(1.125rem,4.2vw,4.5rem)]" />
);

/** One photograph at a time, each as large as the wall allows. */
const Stack = ({ photos }: { photos: Photo[] }) => (
  <ul className="space-y-6 sm:space-y-24">
    {photos.map((p, i) => {
      const ratio = imageFor(p).ratio;
      return (
        <li key={p.id} className={ratio >= 1 && i % 3 === 0 ? '' : 'gutter'}>
          <Shutter className={`${ratio >= 1 ? (i % 3 === 0 ? '' : 'sm:w-[78%]') : 'sm:w-[46%]'} ${i % 2 ? 'sm:ml-auto' : ''}`}><PhotoButton photo={p} set={photos} sizes={ratio >= 1 ? '95vw' : '50vw'} /></Shutter>
        </li>
      );
    })}
  </ul>
);

/** Small and large pieces, loosely grouped. */
const Scatter = ({ photos }: { photos: Photo[] }) => (
  <ul className="gutter flex flex-wrap items-center justify-center gap-x-[5vw] gap-y-8 sm:gap-y-16">
    {photos.map((p, i) => {
      const w = [42, 27, 33, 38, 24, 46][i % 6] * (imageFor(p).ratio < 1 ? 0.78 : 1);
      return <li key={p.id} className="w-[var(--m)] sm:w-[var(--w)]" style={{ '--w': `${w}vw`, '--m': imageFor(p).ratio < 1 ? '40vw' : '100%', marginTop: i % 2 ? '4vw' : 0 } as CSSProperties}><Rise delay={(i % 2) * 0.12}><PhotoButton photo={p} set={photos} sizes="(min-width: 640px) 45vw, 95vw" /></Rise></li>;
    })}
  </ul>
);

const hangs: Record<Species['hang'], (p: { photos: Photo[]; name: string }) => React.JSX.Element> = { frieze: Frieze, stack: Stack, scatter: Scatter };

export default function SpeciesPage() {
  const { slug } = useParams();
  const index = species.findIndex((s) => s.slug === slug);
  const now = species[index];
  useSeo(now ? `${now.name}, photographed by ${site.name}` : 'Room not found', now?.note ?? '');
  if (!now) return <Missing what="There is no room for that animal yet." />;

  const photos = photosOf(now.slug);
  const Hang = hangs[now.hang];
  const cover = findPhoto(now.cover)!;
  const before = species[(index + species.length - 1) % species.length];
  const after = species[(index + 1) % species.length];

  return (
    <main id="main" tabIndex={-1} data-tone="dark" data-over className="text-bone outline-none" style={{ background: now.ground }}>
      <header className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <motion.div initial={{ clipPath: 'inset(0 0 0 30%)' }} animate={{ clipPath: 'inset(0 0 0 0%)' }} transition={{ duration: 1.3, ease: [0.22, 0.8, 0.24, 1] }} className="relative h-[58svh] lg:order-2 lg:h-full">
          <PhotoFrame editAs={edit('species', now.slug)} photo={cover} sizes="(min-width: 1024px) 56vw, 100vw" ratio={null} priority className="h-full" />
          <div className="absolute inset-x-0 top-0 h-36 bg-[linear-gradient(rgb(12_14_11/0.72),transparent)]" />
        </motion.div>
        <div {...edit('species', now.slug)} className="px-[clamp(1.125rem,4.2vw,4.5rem)] pb-14 pt-10 lg:flex lg:flex-col lg:justify-end lg:pt-28">
          <h1 className="t-xl" style={{ color: now.accent }}><Lines lines={[now.name]} delay={0.3} /></h1>
          <p className="mt-1 font-display text-2xl"><i>{now.latin}</i></p>
          <p className="mt-5 max-w-[44ch]">{now.essay}</p>
          <dl className="mt-8 grid max-w-[30rem] gap-5">
            <div><dt className="opacity-80">Together they are called</dt><dd className="font-display text-2xl">{now.collective}</dd></div>
            <Status species={now} />
            <div><dt className="mb-2">Most active: {now.activeLabel}</dt><dd><ActiveHours species={now} /></dd></div>
          </dl>
        </div>
      </header>
      <section aria-label={`${now.name} collection`} className="py-16 sm:py-28">
        {photos.length ? <Hang photos={photos} name={now.name} /> : <Empty>This room is waiting for its first photograph.</Empty>}
      </section>
      <nav aria-label="Other rooms" className="gutter flex justify-between gap-6 border-t border-bone/20 py-8">
        {[before, after].map((s, i) => (
          <Link key={s.slug} to={`/species/${s.slug}`} className="flex min-h-11 items-center gap-4 font-display text-2xl transition-colors duration-300 hover:text-[var(--c)] sm:text-4xl" style={{ '--c': s.accent } as CSSProperties}>{i === 0 && <ArrowLeft />}{s.name}{i === 1 && <ArrowRight />}</Link>
        ))}
      </nav>
    </main>
  );
}
