import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router';
import { site } from '@/data/site';
import { stories } from '@/data/stories';
import type { Photo, Story } from '@/data/types';
import { ArrowRight } from '@/components/Icons';
import { PhotoFrame } from '@/components/PhotoFrame';
import { Rise, Shutter } from '@/components/Reveal';
import { edit } from '@/lib/preview';
import { findPhoto, findPlace, placeLabel } from '@/lib/content';

interface Parts { story: Story; cover: Photo }

const Meta = ({ story }: { story: Story }) => <p className="text-stone">{placeLabel(findPlace(story.location))}. {story.date}</p>;
const Read = ({ story }: { story: Story }) => <Link to={`/stories/${story.slug}`} className="link mt-2" aria-label={`Read the story: ${story.title}`}>Read the story <ArrowRight /></Link>;

/** The first story: its cover fills the wall and drifts behind the page. */
function Lead({ story, cover }: Parts) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['-9%', '9%']);
  return (
    <article>
      <Link to={`/stories/${story.slug}`} data-cursor="Read" tabIndex={-1} aria-hidden className="block">
        <div ref={ref} className="relative h-[60svh] overflow-hidden lg:h-[82svh]">
          <motion.div style={{ y }} className="absolute inset-x-0 -inset-y-[10%]"><PhotoFrame editAs={edit('stories', story.slug)} photo={cover} sizes="100vw" ratio={null} className="h-full" /></motion.div>
        </div>
      </Link>
      <div className="gutter grid gap-x-14 gap-y-4 pt-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div><h3 className="t-xl" {...edit('stories', story.slug)}>{story.title}</h3><div className="mt-3"><Meta story={story} /></div></div>
        <div className="md:pt-3"><p className="prose-field max-w-[46ch]" {...edit('stories', story.slug)}>{story.intro}</p><Read story={story} /></div>
      </div>
    </article>
  );
}

function Card({ story, cover, wide }: Parts & { wide: boolean }) {
  return (
    <article>
      <Shutter>
        <Link to={`/stories/${story.slug}`} data-cursor="Read" tabIndex={-1} aria-hidden className="block">
          <PhotoFrame editAs={edit('stories', story.slug)} photo={cover} sizes={wide ? '95vw' : '(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 95vw'} ratio={null} className={wide ? 'aspect-[4/3] lg:aspect-[2.2]' : 'aspect-[4/3] lg:aspect-[4/5]'} />
        </Link>
      </Shutter>
      <Rise className="mt-5">
        <h3 className="t-md" {...edit('stories', story.slug)}>{story.title}</h3>
        <div className="mt-1"><Meta story={story} /></div>
        <p className="mt-3 max-w-[46ch]" {...edit('stories', story.slug)}>{story.intro}</p>
        <Read story={story} />
      </Rise>
    </article>
  );
}

/** One story large, the others in even rows. */
export function Stories() {
  const [lead, ...rest] = stories.flatMap((story) => { const cover = findPhoto(story.cover); return cover ? [{ story, cover }] : []; });
  const columns = rest.length === 1 ? '' : rest.length === 2 || rest.length === 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3';
  return (
    <section id="stories" tabIndex={-1} data-tone="bone" aria-labelledby="stories-title" className="bg-bone pb-20 pt-20 text-ink outline-none sm:pb-28">
      <div className="gutter flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2 pb-8">
        <h2 id="stories-title" className="t-lg" {...edit('site', 'headings.stories')}>{site.headings.stories}</h2>
        <p className="max-w-[44ch] text-stone" {...edit('site', 'headings.storiesLine')}>{site.headings.storiesLine}</p>
      </div>
      {lead && <Lead key={lead.story.slug} {...lead} />}
      {rest.length > 0 && <div className={`gutter mt-16 grid gap-x-6 gap-y-14 sm:mt-20 lg:gap-x-8 ${columns}`}>{rest.map((r) => <Card key={r.story.slug} {...r} wide={rest.length === 1} />)}</div>}
    </section>
  );
}
