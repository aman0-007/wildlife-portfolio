import { Link } from 'react-router';
import { site } from '@/data/site';
import { species } from '@/data/species';
import { achievements } from '@/data/achievements';
import { places } from '@/data/locations';
import { useExhibition, type SectionId } from './Exhibition';
import { edit } from '@/lib/preview';
import { stories } from '@/data/stories';

export function Footer() {
  const { goTo } = useExhibition();
  const { headings } = site;
  const parts: [SectionId, string][] = [['day', headings.day], ['map', headings.map], ['recognition', headings.recognition], ['contact', headings.contact]];
  const there: Partial<Record<SectionId, boolean>> = { day: site.day.moments.length > 1, map: places.length > 0, recognition: achievements.length > 0 };
  return (
    <footer className="gutter bg-bone pb-24 pt-14 text-stone sm:pb-12">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_repeat(3,auto)] lg:gap-16">
        <p className="max-w-[34ch]" {...edit('site', 'showSampleCredits')}>{site.showSampleCredits ? 'The names, places and texts on this site are sample content. Its photographs are samples from Unsplash, credited when you open them.' : site.headings.footer}</p>
        <ul className="columns-2 gap-10">
          {species.map((s) => <li key={s.slug}><Link className="inline-block py-1.5 hover:text-ink" to={`/species/${s.slug}`}>{s.name}</Link></li>)}
        </ul>
        <ul>
          {stories.map((s) => <li key={s.slug}><Link className="inline-block py-1.5 hover:text-ink" to={`/stories/${s.slug}`}>{s.title}</Link></li>)}
        </ul>
        <ul>
          {parts.filter(([id]) => there[id] ?? true).map(([id, label]) => <li key={id}><button type="button" className="py-1.5 hover:text-ink" onClick={() => goTo(id)}>{label}</button></li>)}
        </ul>
      </div>
      <p className="mt-12">© {new Date().getFullYear()} {site.name}</p>
    </footer>
  );
}
