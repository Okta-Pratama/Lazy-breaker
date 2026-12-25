import type { ReactNode } from 'react';

/**
 * Tombol di bawah lembar isian: menghapus di kiri, lalu batal dan simpan di kanan. Di HP tombol
 * utamanya memenuhi lebar lembar dan yang menghapus turun ke bawahnya, jauh dari jempol.
 */
export function SheetActions({ danger, children }: { danger?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex flex-1 justify-end gap-4 max-sm:basis-full max-sm:*:flex-1 sm:order-last">
        {children}
      </div>
      {danger ? <div className="max-sm:mx-auto sm:-ml-4">{danger}</div> : null}
    </div>
  );
}
