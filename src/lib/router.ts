import { useEffect, useState } from 'react';

export const PAGES = ['home', 'skills', 'bank', 'quests', 'diaries'] as const;
export type Page = (typeof PAGES)[number];

export function parseHash(hash: string): Page {
  const name = hash.slice(0, 50).replace(/^#\/?/, '').split(/[/?]/)[0];
  return (PAGES as readonly string[]).includes(name) ? (name as Page) : 'home';
}

export const href = (p: Page) => (p === 'home' ? '#/' : `#/${p}`);

export function usePage(): Page {
  const [page, setPage] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => { setPage(parseHash(window.location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return page;
}
