import type { Scene, SceneElement } from './blb';
import { revealHiddenBy } from './layers';

/** Bingkai (frame) di papan tulis yang bisa tampil sebagai sampul kartu (06 §4.2). */
export interface FrameInfo {
  elementId: string;
  /** Kosong bila belum diberi nama. */
  name: string;
  width: number;
  height: number;
  /** Berubah bila isi bingkai berubah; dipakai agar yang tetap tidak digambar ulang. */
  hash: string;
}

/** Pengganti id bingkai untuk "seluruh papan". */
export const WHOLE_BOARD = '*';
/** Sisi terpanjang gambar bingkai: tajam di detail kartu, tetap ringan di papan tugas. */
export const FRAME_IMAGE_MAX_SIDE = 1200;
export const FRAME_NAME_MAX = 200;

const num = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : 0);

const isFrame = (e: SceneElement) => e.type === 'frame' && !e.isDeleted;

function membersOf(scene: Scene, elementId: string): SceneElement[] {
  const alive = scene.elements.filter((e) => !e.isDeleted);
  return elementId === WHOLE_BOARD
    ? alive
    : alive.filter((e) => e.id === elementId || e.frameId === elementId);
}

/** FNV-1a 32 bit: cukup untuk membedakan dua versi bingkai yang sama. */
function hashText(text: string): string {
  let h = 2_166_136_261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16_777_619);
  return (h >>> 0).toString(36);
}

function contentHash(scene: Scene, members: SceneElement[]): string {
  // Urutan ikut dihitung: menentukan elemen mana yang tampil di depan.
  const parts = members.map((e) => `${e.id}:${String(e.version)}:${String(e.versionNonce)}`);
  return `${String(members.length)}-${hashText([scene.appState.viewBackgroundColor ?? '', ...parts].join('|'))}`;
}

function boundsOf(members: SceneElement[]) {
  const left = Math.min(...members.map((e) => num(e.x)));
  const top = Math.min(...members.map((e) => num(e.y)));
  return {
    width: Math.round(Math.max(...members.map((e) => num(e.x) + num(e.width))) - left),
    height: Math.round(Math.max(...members.map((e) => num(e.y) + num(e.height))) - top),
  };
}

/** `null` = bingkai tidak ada lagi (atau papan kosong untuk `WHOLE_BOARD`). */
export function inspectFrame(scene: Scene, elementId: string): FrameInfo | null {
  const members = membersOf(scene, elementId);
  const hash = contentHash(scene, members);
  if (elementId === WHOLE_BOARD) {
    return members.length === 0 ? null : { elementId, name: '', ...boundsOf(members), hash };
  }
  const frame = members.find((e) => e.id === elementId && isFrame(e));
  if (!frame) return null;
  return {
    elementId,
    name: typeof frame.name === 'string' ? frame.name.trim().slice(0, FRAME_NAME_MAX) : '',
    width: Math.round(num(frame.width)),
    height: Math.round(num(frame.height)),
    hash,
  };
}

/** Semua bingkai di papan, urut seperti dibaca: kiri ke kanan, lalu atas ke bawah. */
export function listFrames(scene: Scene): FrameInfo[] {
  return scene.elements
    .filter(isFrame)
    .sort((a, b) => num(a.x) - num(b.x) || num(a.y) - num(b.y))
    .map((e) => inspectFrame(scene, e.id))
    .filter((f) => f !== null);
}

/** Isi yang digambar untuk satu bingkai; tetap terlihat walau bingkainya disembunyikan di papan. */
export const frameScene = (scene: Scene, elementId: string): Scene => ({
  ...scene,
  elements: revealHiddenBy(membersOf(scene, elementId), elementId),
});
