import {
  compareVersions,
  mergeBoxes,
  newId,
  pageText,
  removeBox,
  touchBox,
  type PageBox,
  type PageBoxes,
  type PageNote,
  type RowOf,
} from '@lazy-breaker/core';
import type { LazyBreakerDb, Repository } from '@lazy-breaker/db';

export type PageRow = RowOf<'notebook_pages'>;
/** Isi kotak tanpa catatan versinya; versi diurus sesi ini. */
export type BoxContent = { id: string } & Record<string, unknown>;
export interface BoxChange {
  pageId: string;
  id: string;
  /** `null` = hapus. */
  box: BoxContent | null;
}
interface Step {
  key: string | null;
  at: number;
  changes: Map<
    string,
    { pageId: string; id: string; before: BoxContent | null; after: BoxContent | null }
  >;
}

/** Tempat mencatat halaman yang belum tersimpan saat aplikasinya ditutup (About #204). */
export interface PageRescue {
  write(pageId: string, note: PageNote): void;
  read(pageId: string): PageNote | null;
  remove(pageId: string): void;
  ids(): string[];
}

const SAVE_MS = 600;
/** Mengetik terus dianggap satu langkah selama jedanya lebih pendek dari ini. */
const TYPING_PAUSE_MS = 1000;
const MAX_STEPS = 200;
/** Batas server 1 MB per halaman; sisanya untuk catatan versi dan kotak yang terhapus. */
export const PAGE_LIMIT = 900_000;
const EMPTY: PageBoxes = {};

/** Akibat dari perubahan barusan, mis. tulisan yang pindah halaman: diurungkan bersama-sama. */
export const CONTINUE = 'lanjutan';

const contentOf = (box: PageBox | undefined): BoxContent | null => {
  if (!box || box.deleted) return null;
  const content: Partial<PageBox> = { ...box };
  delete content.v;
  return content as BoxContent;
};
const sizes = new WeakMap<PageBox, number>();
function sizeOf(box: PageBox): number {
  let size = sizes.get(box);
  if (size === undefined) sizes.set(box, (size = JSON.stringify(box).length));
  return size;
}

/**
 * Halaman-halaman yang sedang ditulis. Perubahan tampil seketika dari memori, disimpan ke perangkat
 * tiap 0,6 detik, dan digabung per kotak dengan yang datang dari perangkat lain (About #182).
 */
export class BookSession {
  private readonly pages = new Map<string, PageBoxes>();
  private readonly patches = new Map<string, PageNote['patch']>();
  /** Sedang ditulis ke perangkat: bila halamannya mati sekarang, isinya ikut hilang. */
  private readonly writing = new Map<string, PageNote['patch']>();
  private readonly dirty = new Set<string>();
  private readonly listeners = new Set<() => void>();
  private undoSteps: Step[] = [];
  private redoSteps: Step[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private saving: Promise<void> = Promise.resolve();
  private failed = false;

  constructor(
    private readonly db: LazyBreakerDb,
    private readonly repo: Repository<'notebook_pages'>,
    private readonly device: string,
    private readonly now: () => number = Date.now,
    private readonly rescue?: PageRescue,
  ) {}

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  private emit() {
    for (const listener of this.listeners) listener();
  }

  boxes = (pageId: string): PageBoxes => this.pages.get(pageId) ?? EMPTY;
  status = (): 'saved' | 'saving' | 'failed' =>
    this.failed ? 'failed' : this.dirty.size > 0 ? 'saving' : 'saved';
  canUndo = (): boolean => this.undoSteps.length > 0;

  /** Halaman dari perangkat, termasuk yang baru ditarik dari server. */
  receive(rows: readonly PageRow[]): void {
    let changed = false;
    for (const row of rows) {
      const mine = this.pages.get(row.id);
      const next = mine ? this.merge(row.content.boxes, mine) : row.content.boxes;
      if (next !== mine) {
        this.pages.set(row.id, next);
        changed = true;
      }
    }
    if (changed) this.emit();
  }

  /** Kotak yang versinya sama tetap objek yang sama, supaya kursor tidak terganggu. */
  private merge(server: PageBoxes, mine: PageBoxes): PageBoxes {
    const merged: Record<string, PageBox> = {
      ...mergeBoxes(server, mine, () => newId(this.now())),
    };
    let same = Object.keys(merged).length === Object.keys(mine).length;
    for (const [id, box] of Object.entries(merged)) {
      const own = mine[id];
      if (own && compareVersions(own.v, box.v) === 'same') merged[id] = own;
      if (merged[id] !== own) same = false;
    }
    return same ? mine : merged;
  }

  /**
   * Terapkan perubahan sebagai satu langkah Urungkan. `key` yang sama berturut-turut (mengetik di
   * baris yang sama) menjadi satu langkah; `CONTINUE` selalu ikut langkah terakhir. `false` = halamannya sudah penuh.
   */
  change(changes: readonly BoxChange[], key: string | null = null): boolean {
    const step: Step = { key, at: this.now(), changes: new Map() };
    for (const { pageId, id, box } of changes) {
      step.changes.set(`${pageId}/${id}`, {
        pageId,
        id,
        before: contentOf(this.boxes(pageId)[id]),
        after: box,
      });
    }
    if (!this.apply([...step.changes.values()].map((c) => ({ ...c, box: c.after })))) return false;

    const last = this.undoSteps.at(-1);
    const typing = key !== null && last?.key === key && step.at - last.at < TYPING_PAUSE_MS;
    if (last && (typing || key === CONTINUE)) {
      last.at = step.at;
      for (const [k, c] of step.changes) {
        const earlier = last.changes.get(k);
        last.changes.set(k, earlier ? { ...c, before: earlier.before } : c);
      }
    } else {
      this.undoSteps.push(step);
      if (this.undoSteps.length > MAX_STEPS) this.undoSteps.shift();
    }
    this.redoSteps = [];
    this.emit();
    return true;
  }

  private apply(changes: readonly BoxChange[]): boolean {
    const next = new Map<string, Record<string, PageBox>>();
    for (const { pageId, id, box } of changes) {
      const boxes = next.get(pageId) ?? { ...this.boxes(pageId) };
      next.set(pageId, boxes);
      const current = boxes[id];
      if (box) boxes[id] = touchBox({ ...box, id, v: current?.v ?? {} }, this.device);
      else if (current) boxes[id] = removeBox(current, this.device);
    }
    const total = (boxes: PageBoxes) => Object.values(boxes).reduce((n, b) => n + sizeOf(b), 0);
    for (const [pageId, boxes] of next) {
      const size = total(boxes);
      if (size > PAGE_LIMIT && size > total(this.boxes(pageId))) return false;
    }
    for (const [pageId, boxes] of next) {
      this.pages.set(pageId, boxes);
      this.dirty.add(pageId);
    }
    this.schedule();
    return true;
  }

  /** Langkah terakhir dibatalkan; mengembalikan halaman yang berubah supaya bisa ditampilkan. */
  undo(): string | null {
    return this.travel(this.undoSteps, this.redoSteps, 'before');
  }
  redo(): string | null {
    return this.travel(this.redoSteps, this.undoSteps, 'after');
  }
  private travel(from: Step[], to: Step[], side: 'before' | 'after'): string | null {
    const step = from.pop();
    if (!step) return null;
    const changes = [...step.changes.values()];
    this.apply(changes.map((c) => ({ pageId: c.pageId, id: c.id, box: c[side] })));
    // Mengetik sesudahnya memulai langkah baru.
    to.push({ ...step, key: null });
    this.emit();
    return changes[0]?.pageId ?? null;
  }

  /** Judul, bab, dan urutan halaman; lewat antrean yang sama supaya tidak menimpa isi halaman. */
  patch(pageId: string, patch: PageNote['patch']): void {
    this.patches.set(pageId, { ...this.patches.get(pageId), ...patch });
    this.dirty.add(pageId);
    this.schedule();
    this.emit();
  }

  private schedule() {
    this.timer ??= setTimeout(() => void this.flush(), SAVE_MS);
  }

  /**
   * Aplikasinya ditutup, dimuat ulang, atau ditinggalkan: catat seketika yang belum tersimpan, lalu
   * simpan seperti biasa. Catatannya dihapus begitu halamannya tersimpan.
   */
  keep(): void {
    for (const pageId of new Set([...this.dirty, ...this.writing.keys()])) {
      this.rescue?.write(pageId, {
        boxes: this.boxes(pageId),
        patch: { ...this.writing.get(pageId), ...this.patches.get(pageId) },
      });
    }
    void this.flush();
  }

  /** Simpan sekarang ke perangkat, mis. sebelum halaman ditutup. */
  flush(): Promise<void> {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.saving = this.saving.then(() => this.save());
    return this.saving;
  }

  private async save(): Promise<void> {
    for (const pageId of [...this.dirty]) {
      this.dirty.delete(pageId);
      const patch = this.patches.get(pageId) ?? {};
      this.patches.delete(pageId);
      this.writing.set(pageId, patch);
      try {
        const row = await this.db.rows('notebook_pages').get(pageId);
        // Halamannya dihapus di tempat lain selagi ditulis: tidak ada yang bisa disimpan.
        if (!row || row.deleted_at !== null) continue;
        const boxes = this.merge(row.content.boxes, this.boxes(pageId));
        this.pages.set(pageId, boxes);
        await this.repo.update(pageId, {
          ...patch,
          content: { boxes },
          plain_text: pageText(boxes),
        });
        this.failed = false;
        // Yang ditulis sesudahnya belum tersimpan; catatannya menunggu simpanan berikutnya.
        if (!this.dirty.has(pageId)) this.rescue?.remove(pageId);
      } catch (error) {
        console.error('Halaman buku gagal disimpan', error);
        this.failed = true;
        this.dirty.add(pageId);
        this.patches.set(pageId, { ...patch, ...this.patches.get(pageId) });
        this.timer ??= setTimeout(() => void this.flush(), SAVE_MS * 5);
      } finally {
        this.writing.delete(pageId);
      }
    }
    this.emit();
  }
}

/** Catatan yang tertinggal dari aplikasi yang mati digabung ke halamannya di perangkat ini. */
export async function restorePages(
  db: LazyBreakerDb,
  repo: Repository<'notebook_pages'>,
  rescue: PageRescue,
): Promise<void> {
  for (const pageId of rescue.ids()) {
    const note = rescue.read(pageId);
    const row = await db.rows('notebook_pages').get(pageId);
    if (note && row?.deleted_at === null) {
      const boxes = mergeBoxes(row.content.boxes, note.boxes, () => newId(Date.now()));
      await repo.update(pageId, {
        ...note.patch,
        content: { boxes },
        plain_text: pageText(boxes),
      });
    }
    rescue.remove(pageId);
  }
}
