import type { SceneInput } from '@lazy-breaker/core';

function mix(seed: number, text: string): number {
  let h = seed;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16_777_619);
  return h >>> 0;
}

/**
 * Tanda isi kanvas: berubah bila ada elemen (yang belum dihapus) ditambah, dihapus, atau
 * diubah. Tidak bergantung urutan array, jadi pemuatan ulang Excalidraw yang hanya merapikan
 * urutan tidak dianggap perubahan. Gulir, zoom, dan pilihan tidak memengaruhinya; warna proyek ikut
 * dihitung karena disimpan bersama papannya.
 */
export function sceneSignature(scene: Pick<SceneInput, 'elements' | 'appState'>): number {
  let sum = 0;
  let count = 0;
  for (const e of scene.elements) {
    if (e.isDeleted) continue;
    count += 1;
    // Campur id + versi + nonce; penjumlahan membuat hasilnya bebas urutan.
    sum = (sum + mix((e.version * 2_654_435_761) ^ e.versionNonce, e.id)) % 4_294_967_296;
  }
  const colors = scene.appState?.lbColors;
  if (Array.isArray(colors)) sum = (sum + mix(1, colors.join())) % 4_294_967_296;
  return sum * 1_000 + count;
}
