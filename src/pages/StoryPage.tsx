import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Link, useParams } from 'react-router';
import { site } from '@/data/site';
import { stories } from '@/data/stories';
import type { StoryBlock } from '@/data/types';
import { useExhibition } from '@/components/Exhibition';
import { ArrowRight } from '@/components/Icons';
import { PhotoButton } from '@/components/PhotoButton';
import { PhotoFrame } from '@/components/PhotoFrame';
import { PhotoStrip } from '@/components/PhotoStrip';
import { Lines, Rise, Shutter } from '@/components/Reveal';
import { Missing } from '@/components/States';
import { useSeo } from '@/hooks';
import { edit } from '@/lib/preview';
import { findPhoto, findPhotos, findPlace, placeLabel } from '@/lib/content';

function Block({ block, trip }: { block: StoryBlock; trip: ReturnType<typeof findPhotos> }) {
  switch (block.type) {
    case 'text':
      return <div className="gutter"><div className="prose-field mx-auto max-w-[34em] space-y-5">{block.heading && <h2 className="t-md pb-1">{block.heading}</h2>}{block.body.map((p) => <p key={p}>{p}</p>)}</div></div>;
    case 'full': {
      const p = findPhoto(block.photo);
      return p ? <Shutter><PhotoButton photo={p} set={trip} sizes="100vw" ratio={null} frameClass="aspect-[4/5] sm:aspect-[16/9] max-h-[92svh] w-full" /></Shutter> : null;
    }
    case 'pair': {
      const set = findPhotos(block.photos);
      return <div className="gutter grid items-end gap-4 sm:grid-cols-[1.45fr_1fr] sm:gap-6">{set.map((p, i) => <Rise key={p.id} delay={i * 0.12} className={i ? 'sm:mb-[-3rem]' : ''}><PhotoButton photo={p} set={trip} sizes="(min-width: 640px) 55vw, 95vw" /></Rise>)}</div>;
    }
    case 'aside': {
      const p = findPhoto(block.photo);
      return <div className="grid items-center gap-8 md:grid-cols-2">{p && <Shutter from="right"><PhotoButton photo={p} set={trip} sizes="(min-width: 768px) 50vw, 100vw" /></Shutter>}<div className="prose-field space-y-5 px-[clamp(1.125rem,4.2vw,4.5rem)]">{block.body.map((t) => <p key={t} className="max-w-[30em]">{t}</p>)}</div></div>;
    }
    case 'quote':
      return <Rise className="gutter"><p className="t-lg mx-auto max-w-[22ch] text-balance text-center font-display leading-[1.12] text-clay">{block.body}</p></Rise>;
  }
}

export default function StoryPage() {
  const { slug } = useParams();
  const { goTo, setPlace } = useExhibition();
  const index = stories.findIndex((s) => s.slug === slug);
  const story = stories[index];
  useSeo(story ? `${story.title}, a story by ${site.name}` : 'Story not found', story?.intro ?? '');
  const ref = useRef<HTMLElement>(null);
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 900], ['0%', '22%']);
  if (!story) return <Missing what="That story is not on this site." />;

  const cover = findPhoto(story.cover)!;
  const place = findPlace(story.location);
  const trip = findPhotos([story.cover, ...story.photos.filter((id) => id !== story.cover)]);
  const next = stories[(index + 1) % stories.length];
  const nextCover = findPhoto(next.cover)!;

  return (
    <main id="main" tabIndex={-1} className="bg-bone text-ink outline-none">
      <article>
        <header ref={ref} data-tone="dark" data-over className="relative h-svh min-h-[560px] overflow-hidden bg-char text-bone">
          <motion.div style={{ y }} className="absolute inset-0"><PhotoFrame photo={cover} sizes="100vw" ratio={null} priority className="h-full" /></motion.div>
          <div {...edit('stories', story.slug)} className="absolute inset-0 bg-[linear-gradient(rgb(12_14_11/0.45),transparent_24%,transparent_45%,rgb(12_14_11/0.82))]" />
          <div className="gutter absolute inset-x-0 bottom-0 pb-10">
            <h1 className="t-xl max-w-[14ch]" {...edit('stories', story.slug)}><Lines lines={[story.title]} delay={0.3} /></h1>
            <p className="mt-4">{placeLabel(place)}. {story.date}</p>
          </div>
        </header>
        <div data-tone="bone" className="space-y-16 py-16 sm:space-y-28 sm:py-28">
          <p className="gutter t-md mx-auto max-w-[34em] font-display !leading-[1.3]" {...edit('stories', story.slug)}>{story.intro}</p>
          {story.blocks.map((b, i) => <div key={i} {...edit('stories', story.slug)}><Block block={b} trip={trip} /></div>)}
          <section className="pl-[clamp(1.125rem,4.2vw,4.5rem)]" aria-labelledby="trip-title">
            <div className="flex flex-wrap items-baseline gap-x-8 pb-4"><h2 id="trip-title" className="t-md">From this trip</h2>
              {place && <button type="button" className="link" onClick={() => { setPlace(place.id); goTo('map'); }}>Find {place.name} on the map</button>}</div>
            <PhotoStrip photos={trip} height="clamp(15rem, 48vh, 28rem)" label="Photographs from this trip" />
          </section>
        </div>
      </article>
      <Link to={`/stories/${next.slug}`} data-tone="dark" data-over data-cursor="Read" className="relative block h-[62svh] overflow-hidden bg-char text-bone">
        <PhotoFrame photo={nextCover} sizes="100vw" ratio={null} className="h-full opacity-70" decorative />
        <span className="gutter absolute inset-0 flex flex-col justify-end bg-[linear-gradient(transparent_30%,rgb(12_14_11/0.8))] pb-10">
          <span className="flex items-center gap-3">Next story <ArrowRight /></span><span className="t-lg font-display leading-tight">{next.title}</span>
        </span>
      </Link>
    </main>
  );
}
