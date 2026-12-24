import { lazy, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { openSearch, useSearchStore } from '../lib/search-store';

const SearchSheet = lazy(async () => ({ default: (await import('./SearchSheet')).SearchSheet }));

/** Pintasan Ctrl/⌘ K, alamat lama `/search`, dan lembarnya, yang baru dimuat saat pertama dibuka. */
export function SearchHost() {
  const { session } = useData();
  const query = useSearchStore((s) => s.query);
  const setQuery = useSearchStore((s) => s.setQuery);
  const [params, setParams] = useSearchParams();
  const asked = params.get('search');
  const [loaded, setLoaded] = useState(false);
  if (query !== null && !loaded) setLoaded(true);

  useEffect(() => {
    if (asked === null) return;
    setQuery(asked);
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('search');
        return next;
      },
      { replace: true },
    );
  }, [asked, setQuery, setParams]);

  useEffect(() => {
    if (!session) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      // Jangan menumpuk di atas dialog lain yang sedang diisi.
      if (!document.querySelector('[role="dialog"], [role="alertdialog"]')) openSearch();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      // Pindah ke layar penuh atau keluar: jangan terbuka lagi sendiri nanti.
      setQuery(null);
    };
  }, [session, setQuery]);

  return session && loaded ? (
    <Suspense fallback={null}>
      <SearchSheet />
    </Suspense>
  ) : null;
}
