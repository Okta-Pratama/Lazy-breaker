import { v5 as uuidv5, v7 as uuidv7 } from 'uuid';

/**
 * Namespace UUID v5 untuk semua id deterministik Lazy Breaker.
 * JANGAN PERNAH DIUBAH: id mesin yang sudah tersimpan dihitung dari nilai ini (01-arsitektur §4.2).
 */
export const LB_NAMESPACE = '5b0c6a5e-2f43-4b8e-9c1d-7a2f6e3b8d41';

/**
 * Id baris baru buatan client (UUID v7, terurut waktu).
 * `nowMs` disuntikkan karena packages/core tidak boleh membaca jam sendiri.
 */
export function newId(nowMs: number, random?: Uint8Array): string {
  return random ? uuidv7({ msecs: nowMs, seq: 0, random }) : uuidv7({ msecs: nowMs });
}

/**
 * Id deterministik untuk baris yang bisa dibuat dua perangkat secara terpisah
 * (mis. kuota `base` per hari, progres per buku). Id sama → upsert tidak menggandakan data.
 */
export function deterministicId(parts: readonly (string | number)[]): string {
  if (parts.length === 0) throw new RangeError('deterministicId butuh minimal satu bagian');
  return uuidv5(parts.join(':'), LB_NAMESPACE);
}
