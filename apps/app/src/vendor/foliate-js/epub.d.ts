// Lazy Breaker: deklarasi tipe untuk epub.js upstream (foliate-js tidak menyertakan tipe).
// Hanya bagian yang dipakai aplikasi; lihat README.md.

export interface TocItem {
  label: string;
  href: string;
  subitems?: TocItem[] | null;
}

/** Antarmuka pembaca ZIP yang diharapkan `EPUB` (README upstream, "Archived Files"). */
export interface EpubLoader {
  loadText(name: string): string | null | Promise<string | null>;
  loadBlob(name: string, type?: string): Blob | null | Promise<Blob | null>;
  getSize(name: string): number;
  sha1?: (data: string) => Promise<Uint8Array>;
}

export interface EpubSection {
  id: string;
  linear?: string;
  size: number;
  cfi?: string;
  load(): Promise<string>;
  unload(): void;
  createDocument(): Promise<Document>;
}

/** `detail` event `load` pada `transformTarget`: set `allow = false` untuk menolak sumber daya. */
export interface TransformLoadDetail {
  type: string;
  isScript: boolean;
  allow: boolean | Promise<boolean>;
}

/** `detail` event `data` pada `transformTarget`: ubah `data`/`type` sebelum jadi blob URL. */
export interface TransformDataDetail {
  data: string | Blob | Promise<string | Blob>;
  type: string;
  readonly name: string;
}

export type AnchorFn = (doc: Document) => Range | Element | number | null;

export interface Resolved {
  index: number;
  anchor: AnchorFn;
}

export class EPUB {
  constructor(loader: EpubLoader);
  init(): Promise<this>;
  sections: EpubSection[];
  toc?: TocItem[];
  pageList?: TocItem[];
  metadata?: { title?: string | Record<string, string>; language?: string | string[] };
  rendition?: { layout?: string };
  dir?: string;
  /** Ada setelah `init()`. */
  transformTarget: EventTarget;
  resolveHref(href: string): Resolved | null;
  resolveCFI(cfi: string): Resolved;
  splitTOCHref(href: string): string[];
  destroy(): void;
}
