import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { achievements } from '@/data/achievements';
import { places } from '@/data/locations';
import { site } from '@/data/site';
import { species } from '@/data/species';
import { stories } from '@/data/stories';
import { useExhibition, type SectionId } from '@/components/Exhibition';
import { useSeo } from '@/hooks';
import { About } from '@/sections/About';
import { Contact } from '@/sections/Contact';
import { Day } from '@/sections/Day';
import { Hero } from '@/sections/Hero';
import { Recognition } from '@/sections/Recognition';
import { Stories } from '@/sections/Stories';
import { hasWall } from '@/lib/content';
import { Wall } from '@/sections/Wall';
import { Year } from '@/sections/Year';
import { Wild } from '@/sections/Wild';
import { Work } from '@/sections/Work';
import { WorldMap } from '@/sections/WorldMap';

/** `back`: the visitor returned here, so the page keeps their place. */
export function Home({ back }: { back: boolean }) {
  const { goTo } = useExhibition();
  const section = (useLocation().state as { section?: SectionId } | null)?.section;
  useSeo(site.seo.title, site.seo.description);

  // Arriving from another page, go straight to the section that was asked for
  useEffect(() => {
    if (!section || back) return;
    const t = setTimeout(() => goTo(section, true), 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <script type="application/ld+json">{JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: site.name, jobTitle: 'Wildlife and nature photographer', description: site.seo.description })}</script>
      <Hero /><Work />
      {hasWall() && <Wall />}
      {species.length > 0 && <Wild />}
      {stories.length > 0 && <Stories />}
      <Day />
      <About />
      {places.length > 0 && <WorldMap />}
      {site.year.months.length > 0 && <Year />}
      {achievements.length > 0 && <Recognition />}
      <Contact />
    </main>
  );
}
