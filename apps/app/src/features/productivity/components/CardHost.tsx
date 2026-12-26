import { lazy, Suspense, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';

// Penulis catatan dan pemilih gambarnya berat; Hari Ini tidak perlu memuatnya sebelum dibuka.
const CardDetail = lazy(async () => ({ default: (await import('./CardDetail')).CardDetail }));

/** Detail tugas dari alamat `?card=…`, di atas halaman mana pun yang menampilkan tugasnya. */
export function CardHost({ onBoard = false }: { onBoard?: boolean }) {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation() as { state: unknown };
  const id = params.get('card');
  // Sekali dimuat tetap terpasang, supaya lembarnya sempat bergerak keluar.
  const [used, setUsed] = useState(id !== null);
  if (id !== null && !used) setUsed(true);
  if (!used) return null;
  return (
    <Suspense fallback={null}>
      <CardDetail
        cardId={id}
        onBoard={onBoard}
        onClose={() =>
          setParams(
            (prev) => {
              const next = new URLSearchParams(prev);
              next.delete('card');
              return next;
            },
            { replace: true, preventScrollReset: true, state },
          )
        }
      />
    </Suspense>
  );
}
