import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useBook, BookContext, type Book } from '../lib/book-context';
import type { PageRow } from '../lib/book-session';
import { PageView } from './PageView';

const WAIT_MS = 8000;
const NONE: ReadonlySet<string> = new Set();

/** Semua halaman untuk dicetak. Tidak tampil di layar; lihat `@media print` di notebooks.css. */
export function PrintBook({
  pages,
  dateOf,
  onReady,
}: {
  pages: PageRow[];
  dateOf: (index: number) => string | null;
  onReady: () => void;
}) {
  const book = useBook();
  const root = useRef<HTMLDivElement>(null);
  const readOnly = useMemo<Book>(
    () => ({
      ...book,
      canWrite: false,
      scale: 1,
      active: null,
      selected: null,
      draft: null,
      pen: null,
      flowing: NONE,
      register: () => undefined,
    }),
    [book],
  );

  const ready = useRef(onReady);
  useEffect(() => {
    ready.current = onReady;
  });
  useEffect(() => {
    const started = performance.now();
    // Gambar dan rumus dimuat belakangan; tanpa menunggu, hasil cetaknya bolong.
    const timer = setInterval(() => {
      const el = root.current;
      if (!el) return;
      const images = [...el.querySelectorAll('img')].every((i) => i.complete);
      const formulas = [...el.querySelectorAll('.nb-formula')].every((f) => f.querySelector('svg'));
      const waited = performance.now() - started;
      if ((waited > 300 && images && formulas) || waited > WAIT_MS) {
        clearInterval(timer);
        ready.current();
      }
    }, 100);
    return () => clearInterval(timer);
  }, []);

  return createPortal(
    <div ref={root} className="nb-print">
      <BookContext value={readOnly}>
        {pages.map((page, i) => (
          <PageView key={page.id} page={page} number={i + 1} date={dateOf(i)} />
        ))}
      </BookContext>
    </div>,
    document.body,
  );
}
