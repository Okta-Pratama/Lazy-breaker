import type { z } from 'zod';
import type { pageBoxSchema } from '../schemas/tables';

export type PageBox = z.infer<typeof pageBoxSchema>;
export type PageBoxes = Readonly<Record<string, PageBox>>;
type Versions = Readonly<Record<string, number>>;

/** Urutan dua versi kotak; `both` = diubah di dua perangkat tanpa saling tahu. */
export function compareVersions(a: Versions, b: Versions): 'same' | 'newer' | 'older' | 'both' {
  let newer = false;
  let older = false;
  for (const device of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const diff = (b[device] ?? 0) - (a[device] ?? 0);
    if (diff > 0) newer = true;
    if (diff < 0) older = true;
  }
  if (newer && older) return 'both';
  return newer ? 'newer' : older ? 'older' : 'same';
}

/** Tandai kotak sebagai diubah di perangkat ini. */
export function touchBox(box: PageBox, device: string): PageBox {
  return { ...box, v: { ...box.v, [device]: (box.v[device] ?? 0) + 1 } };
}

/** Kotak terhapus tetap dicatat supaya tidak muncul lagi dari perangkat yang tertinggal. */
export function removeBox(box: PageBox, device: string): PageBox {
  return touchBox({ id: box.id, v: box.v, deleted: true }, device);
}

function joinVersions(a: Versions, b: Versions): Record<string, number> {
  const joined = { ...a };
  for (const [device, n] of Object.entries(b)) joined[device] = Math.max(joined[device] ?? 0, n);
  return joined;
}

/** Isi kotak tanpa versinya, tidak bergantung urutan kunci (jsonb di server mengurutkannya ulang). */
function fingerprint(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v !== null && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  );
}
const sameContent = (a: PageBox, b: PageBox) =>
  fingerprint({ ...a, v: null }) === fingerprint({ ...b, v: null });

/**
 * Gabungkan isi halaman dari server dengan yang sedang dibuka. Aturannya sama dengan
 * `notebook_merge_boxes` di database: per kotak, dan bila kotak yang sama diubah bersamaan,
 * `mine` disimpan sebagai salinan supaya tidak ada tulisan yang hilang.
 */
export function mergeBoxes(server: PageBoxes, mine: PageBoxes, newId: () => string): PageBoxes {
  const result: Record<string, PageBox> = { ...server };
  for (const [id, box] of Object.entries(mine)) {
    const other = server[id];
    const order = other ? compareVersions(other.v, box.v) : 'newer';
    if (!other || order === 'newer') result[id] = box;
    else if (order === 'both') {
      const v = joinVersions(other.v, box.v);
      if (other.deleted) result[id] = { ...box, v };
      else {
        result[id] = { ...other, v };
        if (!box.deleted && !sameContent(other, box)) {
          const copy = newId();
          result[copy] = { ...box, id: copy, copyOf: id };
        }
      }
    }
  }
  return result;
}

/** Teks halaman untuk Cari, urut dari atas; sama dengan yang dihitung trigger di server. */
export function pageText(boxes: PageBoxes): string {
  return Object.values(boxes)
    .filter((box) => !box.deleted && box.text)
    .sort((a, b) => (a.y ?? 0) - (b.y ?? 0) || (a.x ?? 0) - (b.x ?? 0) || (a.id < b.id ? -1 : 1))
    .map((box) => box.text)
    .join('\n')
    .slice(0, 20_000);
}
