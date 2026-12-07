import type { SceneInput } from '@lazy-breaker/core';

/**
 * Tanda isi kanvas: berubah bila ada elemen (yang belum dihapus) ditambah, dihapus, atau
 * diubah. Tidak bergantung urutan array, jadi pemuatan ulang Excalidraw yang hanya merapikan
 * urutan tidak dianggap perubahan. Gulir, zoom, dan pilihan tidak memengaruhinya.
 */
export function sceneSignature(scene: Pick<SceneInput, 'elements'>): number {
  let sum = 0;
  let count = 0;
  for (const e of scene.elements) {
    if (e.isDeleted) continue;
    count += 1;
    // Campur id + versi + nonce; penjumlahan membuat hasilnya bebas urutan.
    let h = (e.version * 2_654_435_761) ^ e.versionNonce;
    for (let i = 0; i < e.id.length; i += 1) h = Math.imul(h ^ e.id.charCodeAt(i), 16_777_619);
    sum = (sum + (h >>> 0)) % 4_294_967_296;
  }
  return sum * 1_000 + count;
}
