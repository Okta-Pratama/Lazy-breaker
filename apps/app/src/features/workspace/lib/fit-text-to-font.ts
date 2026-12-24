import { DESIGN_FONT } from '@lazy-breaker/core';

/** Nama keluarga font tulisan tangan bawaan Excalidraw (teks template & teks baru). */
const HAND_FONT = 'Excalifont';
/** Huruf komponen Rancang; hanya dimuat bila dipakai. */
const DESIGN_FAMILY = 'Nunito';
const WAIT_MS = 4_000;

interface TextLike {
  id: string;
  type: string;
  width: number;
  height: number;
  isDeleted?: boolean;
  fontFamily?: number;
}

/**
 * Lebar teks Excalidraw diukur saat elemen dibuat. Template dibuat saat editor baru dipasang,
 * sebelum Excalifont selesai dimuat, jadi diukur dengan font cadangan yang lebih sempit dan
 * hurufnya terpotong ("Judul mater"). Fungsi ini menunggu font termuat lalu mengukur ulang
 * semua teks; papan lama yang terlanjur tersimpan terpotong ikut diperbaiki.
 *
 * `remeasure` = `restoreElements(…, { refreshDimensions: true, repairBindings: true })`
 * dari Excalidraw (tanpa `repairBindings`, ukuran tidak dihitung ulang);
 * `apply` dipanggil hanya bila ada ukuran yang benar-benar berubah, beserta id teks yang berubah.
 */
export async function fitTextToFont<T extends TextLike>(
  elements: () => readonly T[],
  remeasure: (elements: readonly T[]) => T[],
  apply: (elements: T[], changedIds: ReadonlySet<string>) => void,
  fonts: FontFaceSet | undefined = typeof document === 'undefined' ? undefined : document.fonts,
): Promise<boolean> {
  if (!fonts) return false;
  await loadFamily(fonts, HAND_FONT);
  if (elements().some((e) => e.fontFamily === DESIGN_FONT && !e.isDeleted)) {
    await loadFamily(fonts, DESIGN_FAMILY);
  }
  const current = elements();
  if (!current.some((e) => e.type === 'text' && !e.isDeleted)) return false;
  const next = remeasure(current);
  const before = new Map(current.map((e) => [e.id, e]));
  const changed = new Set(
    next
      .filter((e) => {
        const old = before.get(e.id);
        return (
          e.type === 'text' &&
          old !== undefined &&
          (old.width !== e.width || old.height !== e.height)
        );
      })
      .map((e) => e.id),
  );
  if (changed.size > 0) apply(next, changed);
  return changed.size > 0;
}

/** Excalidraw mendaftarkan font-nya sendiri setelah dipasang: tunggu sampai ada lalu muat. */
async function loadFamily(fonts: FontFaceSet, family: string): Promise<void> {
  const deadline = Date.now() + WAIT_MS;
  for (;;) {
    const faces = [...fonts].filter((f) => f.family.replace(/["']/g, '') === family);
    if (faces.length > 0) {
      await Promise.allSettled(faces.map((f) => f.load()));
      return;
    }
    if (Date.now() > deadline) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

/** Dipanggil sebelum menyisipkan komponen Rancang, supaya lebar teksnya langsung benar. */
export async function loadDesignFont(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  await loadFamily(document.fonts, DESIGN_FAMILY);
}
