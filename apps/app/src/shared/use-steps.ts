import { useSearchParams } from 'react-router';

/**
 * Langkah pemasangan yang tersimpan di alamatnya (`?step=`), supaya tombol kembali HP mundur satu
 * langkah, bukan keluar dari pemasangannya.
 */
export function useSteps<T extends string>(steps: readonly [T, ...T[]]) {
  const [params, setParams] = useSearchParams();
  const wanted = params.get('step');
  const index = Math.max(
    0,
    steps.findIndex((s) => s === wanted),
  );
  return {
    step: steps[index] ?? steps[0],
    index,
    /** Langkah sebelumnya, untuk panah kembali di atas halaman. */
    previous: steps[index - 1] ?? null,
    next: steps[index + 1] ?? null,
    go: (step: T) => setParams({ step }),
  };
}
