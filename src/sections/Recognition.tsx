import { achievements } from '@/data/achievements';
import { site } from '@/data/site';
import { edit, editing } from '@/lib/preview';

/** Awards and publications by year, beside the person who earned them. */
export function Recognition() {
  const years = [...new Set(achievements.map((a) => a.year))].sort((a, b) => b - a);
  return (
    <div id="recognition" tabIndex={-1} className="mt-14 scroll-mt-20 outline-none">
      <h3 className="t-md" {...edit('site', 'headings.recognition')}>{site.headings.recognition}</h3>
      {site.showSampleCredits && <p className="mt-1 text-stone">Sample entries, to be replaced.</p>}
      <dl className="mt-5">
        {years.map((year) => (
          <div key={year} className="grid grid-cols-[4rem_minmax(0,1fr)] border-t border-ink/25 py-3 sm:grid-cols-[6rem_minmax(0,1fr)]">
            <dt className="font-display text-xl leading-snug">{year}</dt>
            <dd className="space-y-2">
              {achievements.filter((a) => a.year === year).map((a) => {
                const body = <><span className="font-display text-xl leading-snug">{a.title}</span><span className="block text-stone">{a.kind}, {a.by}</span></>;
                return <div key={a.title} {...edit('achievements', achievements.indexOf(a))}>{a.url && !editing ? <a href={a.url} target="_blank" rel="noreferrer" className="block hover:text-clay">{body}</a> : body}</div>;
              })}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
