import { useEffect, useState } from 'react';

export function useMedia(query: string) {
  const [match, set] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => set(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}

/** Page title and description for the current route. */
export function useSeo(title: string, description: string) {
  useEffect(() => {
    document.title = title;
    const set = (sel: string, v: string) => document.querySelector(sel)?.setAttribute('content', v);
    set('meta[name="description"]', description);
    set('meta[property="og:title"]', title);
    set('meta[property="og:description"]', description);
  }, [title, description]);
}
