import { Link } from 'react-router';
import { site } from '@/data/site';
import { species } from '@/data/species';
import { edit } from '@/lib/preview';
import { stories } from '@/data/stories';

export function Footer() {
  return (
    <footer className="gutter bg-char pb-24 pt-14 text-sm text-ash sm:pb-12">
      <div className="grid gap-10 sm:grid-cols-3">
        <p className="max-w-[34ch]" {...edit('site', 'showSampleCredits')}>{site.showSampleCredits ? 'The names, places and texts on this site are sample content. Its photographs are samples from Unsplash, credited when you open them.' : site.headings.footer}</p>
        <ul className="columns-2 sm:justify-self-center">
          {species.map((s) => <li key={s.slug}><Link className="inline-block py-1.5 hover:text-bone" to={`/species/${s.slug}`}>{s.name}</Link></li>)}
        </ul>
        <ul className="sm:justify-self-end">
          {stories.map((s) => <li key={s.slug}><Link className="inline-block py-1.5 hover:text-bone" to={`/stories/${s.slug}`}>{s.title}</Link></li>)}
        </ul>
      </div>
      <p className="mt-12">© {new Date().getFullYear()} {site.name}</p>
    </footer>
  );
}
