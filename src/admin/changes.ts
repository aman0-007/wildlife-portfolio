import type { Content } from '@/data/types';
import { lists, paths, siteGroups, type ListName } from './schema';

type Obj = Record<string, any>;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const at = (o: Obj, path: string) => path.split('.').reduce<any>((v, k) => v?.[k], o);
const NOUN: Record<string, string> = { photos: 'photograph', stories: 'story', species: 'room', locations: 'place', achievements: 'achievement', trips: 'trip', categories: 'category' };

/** What differs from the published site, in words. */
export function describe(before: Content, after: Content): string[] {
  const out: string[] = [];
  for (const name of ['photos', ...Object.keys(lists)] as ('photos' | ListName)[]) {
    const a = before[name] as Obj[], b = after[name] as Obj[];
    if (same(a, b)) continue;
    const idKey = name === 'photos' ? 'id' : lists[name].id, label = name === 'photos' ? 'title' : lists[name].name;
    const key = (x: Obj) => (idKey ? x[idKey] : `${x.title}|${x.year}`);
    const say = (verb: string, x: Obj) => out.push(`${verb} ${NOUN[name]} “${x[label] || 'Untitled'}”`);
    const old = new Map(a.map((x) => [key(x), x])), now = new Map(b.map((x) => [key(x), x]));
    for (const x of b) { const o = old.get(key(x)); if (!o) say('Add', x); else if (!same(o, x)) say(o.image !== x.image ? 'Replace image of' : 'Edit', x); }
    for (const x of a) if (!now.has(key(x))) say('Delete', x);
    const kept = (l: Obj[], other: Map<any, Obj>) => l.map(key).filter((k) => other.has(k));
    if (!same(kept(a, now), kept(b, old))) out.push(`Reorder ${name === 'photos' ? 'photographs' : lists[name].title.toLowerCase()}`);
  }
  for (const g of siteGroups) if (paths(g.fields).filter((p) => p !== 'headings').some((p) => !same(at(before.site, p), at(after.site, p)))) out.push(`Edit texts: ${g.title}`);
  return out;
}

export function message(changes: string[]) {
  const first = changes.length > 2 ? `${changes[0]} and ${changes.length - 1} more changes` : changes.join(', ');
  return changes.length > 2 ? `${first}\n\n${changes.join('\n')}` : first || 'Update content';
}
