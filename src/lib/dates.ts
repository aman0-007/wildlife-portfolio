import type { Trip } from '../data/types';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const isDate = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s));
const pad = (n: number) => String(n).padStart(2, '0');
/** Today where the visitor is, as 2027-02-08. Dates in this form compare as text. */
export function today() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export const parts = (s: string) => { const [y, m, d] = s.split('-').map(Number); return { y, m: m - 1, d }; };

/** Trips that are not over yet, soonest first. */
export const upcoming = (all: Trip[]) => all.filter((t) => isDate(t.from) && isDate(t.to) && t.to >= today()).sort((a, b) => a.from.localeCompare(b.from));
export const isNow = (t: Trip) => t.from <= today() && t.to >= today();

/** 8 to 14 February 2027 */
export function span({ from, to }: Pick<Trip, 'from' | 'to'>) {
  const a = parts(from), b = parts(to);
  const end = `${b.d} ${MONTHS[b.m]} ${b.y}`;
  if (from === to) return end;
  return `${a.d}${a.m !== b.m || a.y !== b.y ? ` ${MONTHS[a.m]}` : ''}${a.y !== b.y ? ` ${a.y}` : ''} to ${end}`;
}
/** Position in a year of twelve equal months, from 0 to 12. */
export function yearPosition(date: string) { const { y, m, d } = parts(date); return m + (d - 1) / new Date(y, m + 1, 0).getDate(); }
/** Months a trip touches, 0 to 11. */
export function monthsOf(t: Trip) {
  const a = parts(t.from), b = parts(t.to), n = Math.min(12, (b.y - a.y) * 12 + b.m - a.m + 1);
  return Array.from({ length: n }, (_, i) => (a.m + i) % 12);
}
