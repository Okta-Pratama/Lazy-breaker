import { CaptureUpdateAction } from '@excalidraw/excalidraw';
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { AppState, ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { effectPreload, isPreload, type SceneElement, type SceneFile } from '@lazy-breaker/core';

/** Benda sedang ditarik, diputar, atau diketik; gambar efeknya cukup direntangkan dulu. */
export const isBusy = (state: AppState): boolean =>
  state.isResizing ||
  state.isRotating ||
  state.selectedElementsAreBeingDragged ||
  state.newElement !== null ||
  state.multiElement !== null ||
  state.editingTextElement !== null;

/**
 * Excalidraw tidak memberi tahu kapan gambarnya siap. Gambar yang sama dimintakan sekali lagi
 * setelah permintaannya, jadi `onload` di sini selalu menyusul miliknya. (`decode()` tidak bisa
 * dipakai: selesainya lebih dulu, dan kotak abunya lalu menetap di cache kanvas.)
 */
const loaded = (dataURL: string) =>
  new Promise<void>((done) => {
    const image = new Image();
    image.onload = () => done();
    // Gagal pun dianggap selesai: menunggu lagi tidak akan memperbaikinya.
    image.onerror = () => done();
    image.src = dataURL;
  });
const nextFrame = () => new Promise((done) => requestAnimationFrame(done));

/** Semua elemen papan, tanpa elemen pemuat gambar. */
export const boardElements = (excalidraw: ExcalidrawImperativeAPI): SceneElement[] =>
  (excalidraw.getSceneElementsIncludingDeleted() as unknown as SceneElement[]).filter(
    (e) => !isPreload(e),
  );

/** Muat gambar efek ke Excalidraw sebelum dipakai (lihat `effectPreload`). */
export async function loadEffects(
  excalidraw: ExcalidrawImperativeAPI,
  files: SceneFile[],
  ready: Set<string>,
): Promise<void> {
  excalidraw.updateScene({
    elements: [
      ...boardElements(excalidraw),
      ...files.map(effectPreload),
    ] as unknown as ExcalidrawElement[],
    captureUpdate: CaptureUpdateAction.NEVER,
  });
  excalidraw.addFiles(files as unknown as Parameters<typeof excalidraw.addFiles>[0]);
  // `addFiles` merapikan isi SVG-nya, jadi alamatnya dibaca sesudahnya.
  await Promise.all(files.map((file) => loaded(file.dataURL ?? '')));
  await nextFrame();
  for (const file of files) ready.add(file.id);
}
