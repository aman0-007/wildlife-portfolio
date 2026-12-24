import type { ReactNode } from 'react';
import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router';
import { site } from '@/data/site';
import { stories } from '@/data/stories';
import type { Photo, Story } from '@/data/types';
import { ArrowRight } from '@/components/Icons';
import { PhotoButton } from '@/components/PhotoButton';
import { PhotoFrame } from '@/components/PhotoFrame';
import { Rise, Shutter } from '@/components/Reveal';
import { edit } from '@/lib/preview';
import { findPhoto, findPhotos, findPlace, placeLabel } from '@/lib/content';

interface Parts { story: Story; cover: Photo; trip: Photo[] }

const Meta = ({ story }: { story: Story }) => <p className="text-[0.95rem] opacity-80">{placeLabel(findPlace(story.location))}. {story.date}</p>;
const Read = ({ story }: { story: Story }) => <Link to={`/stories/${story.slug}`} className="link mt-3" aria-label={`Read the story: ${story.title}`}>Read the story <ArrowRight /></Link>;
const Cover = ({ story, children }: { story: Story; children: ReactNode }) => <Link to={`/stories/${story.slug}`} data-cursor="Read" tabIndex={-1} aria-hidden className="block">{children}</Link>;

/** Cover across the whole wall, drifting behind its title. */
function Bleed({ story, cover, trip }: Parts) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['-9%', '9%']);
  return (
    <article>
      <Cover story={story}>
        <div ref={ref} className="relative h-[78svh] overflow-hidden lg:h-[92svh]">
          <motion.div style={{ y }} className="absolute inset-x-0 -inset-y-[10%]"><PhotoFrame editAs={edit('stories', story.slug)} photo={cover} sizes="100vw" ratio={null} className="h-full" /></motion.div>
        </div>
      </Cover>
      <div className="gutter grid gap-x-14 gap-y-8 pt-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div><h3 className="t-xl" {...edit('stories', story.slug)}>{story.title}</h3><div className="mt-4"><Meta story={story} /></div></div>
        <div className="md:pt-3">
          <p className="prose-field max-w-[46ch]" {...edit('stories', story.slug)}>{story.intro}</p><Read story={story} />
          <div className="mt-8 grid grid-cols-[1fr_1.5fr] items-end gap-3">
            {trip.slice(0, 2).map((p) => <PhotoButton key={p.id} photo={p} set={trip} sizes="30vw" ratio={p === trip[0] ? 0.8 : 1.3} />)}
          </div>
        </div>
      </div>
    </article>
  );
}

/** A tall cover running off the right edge, with the text low on the left. */
function Split({ story, cover, trip }: Parts) {
  return (
    <article className="grid gap-y-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <Shutter from="left" className="md:order-2"><Cover story={story}><PhotoFrame editAs={edit('stories', story.slug)} photo={cover} sizes="(min-width: 768px) 55vw, 100vw" ratio={0.86} /></Cover></Shutter>
      <div className="flex flex-col justify-between gap-12 px-[clamp(1.125rem,4.2vw,4.5rem)] md:order-1 md:pr-14">
        {trip[0] && <Rise className="hidden w-[58%] md:block"><PhotoButton photo={trip[0]} set={trip} sizes="26vw" /></Rise>}
        <Rise><h3 className="t-lg" {...edit('stories', story.slug)}>{story.title}</h3><div className="mt-3"><Meta story={story} /></div><p className="mt-5 max-w-[46ch] text-lg" {...edit('stories', story.slug)}>{story.intro}</p><Read story={story} /></Rise>
      </div>
    </article>
  );
}

/** A wide strip like a horizon, its story set beneath in a single line of thought. */
function Panorama({ story, cover, trip }: Parts) {
  return (
    <article className="gutter">
      <div className="grid gap-x-10 gap-y-4 pb-7 md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:items-end">
        <div><h3 className="t-lg max-w-[14ch]" {...edit('stories', story.slug)}>{story.title}</h3></div>
        <div><p {...edit('stories', story.slug)}>{story.intro}</p><Read story={story} /></div>
      </div>
      <Shutter><Cover story={story}><PhotoFrame editAs={edit('stories', story.slug)} photo={cover} sizes="95vw" ratio={null} className="aspect-[4/3] md:aspect-[2.35]" /></Cover></Shutter>
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Meta story={story} />
        <div className="grid grid-cols-3 gap-3">{trip.slice(0, 3).map((p) => <PhotoButton key={p.id} photo={p} set={trip} sizes="22vw" ratio={1.25} caption={false} />)}</div>
      </div>
    </article>
  );
}

/** Three photographs hung as one piece. */
function Triptych({ story, cover, trip }: Parts) {
  const [left, right] = trip.filter((p) => p !== cover);
  return (
    <article className="gutter">
      <div className="grid grid-cols-2 items-center gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1fr)] md:gap-5">
        <Shutter className="col-span-2 md:order-2 md:col-span-1"><Cover story={story}><PhotoFrame editAs={edit('stories', story.slug)} photo={cover} sizes="(min-width: 768px) 44vw, 95vw" ratio={0.95} /></Cover></Shutter>
        {left && <div className="md:order-1 md:self-end"><PhotoButton photo={left} set={trip} sizes="26vw" ratio={0.78} /></div>}
        {right && <div className="md:order-3 md:self-start"><PhotoButton photo={right} set={trip} sizes="26vw" ratio={0.78} /></div>}
      </div>
      <div className="mx-auto mt-8 max-w-[44rem] text-center"><h3 className="t-lg" {...edit('stories', story.slug)}>{story.title}</h3><div className="mt-3"><Meta story={story} /></div><p className="mx-auto mt-4 max-w-[52ch] text-lg" {...edit('stories', story.slug)}>{story.intro}</p><Read story={story} /></div>
    </article>
  );
}

const layouts = { bleed: Bleed, split: Split, panorama: Panorama, triptych: Triptych };

export function Stories() {
  return (
    <section id="stories" tabIndex={-1} data-tone="bone" aria-labelledby="stories-title" className="bg-bone pb-28 pt-20 text-ink outline-none sm:pb-40">
      <div className="gutter flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2 pb-8">
        <h2 id="stories-title" className="t-md" {...edit('site', 'headings.stories')}>{site.headings.stories}</h2>
        <p className="max-w-[44ch] text-stone" {...edit('site', 'headings.storiesLine')}>{site.headings.storiesLine}</p>
      </div>
      <div className="space-y-28 sm:space-y-40">
        {stories.map((story) => {
          const Layout = layouts[story.layout];
          const cover = findPhoto(story.cover);
          return cover && <Layout key={story.slug} story={story} cover={cover} trip={findPhotos(story.photos)} />;
        })}
      </div>
    </section>
  );
}
