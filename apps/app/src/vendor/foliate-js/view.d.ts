// Lazy Breaker: deklarasi tipe untuk view.js upstream (elemen <foliate-view>). Lihat README.md.
import type { EPUB, Resolved, TocItem } from './epub.js';
import type { DrawFn } from './overlayer.js';

export type { TocItem } from './epub.js';

export interface RelocateDetail {
  /** Progres seluruh buku 0–1 (berdasarkan ukuran bagian). */
  fraction: number;
  section?: { current: number; total: number };
  location?: { current: number; next: number; total: number };
  tocItem?: TocItem | null;
  pageItem?: TocItem | null;
  /** CFI rentang yang sedang terlihat. */
  cfi: string;
  range: Range;
}

export interface ViewAnnotation {
  value: string;
  color?: string;
}

export interface SearchExcerpt {
  pre: string;
  match: string;
  post: string;
}

export interface SearchSectionResult {
  label: string;
  subitems: { cfi: string; excerpt: SearchExcerpt }[];
}

export type SearchYield = 'done' | { progress: number } | SearchSectionResult;

export interface SearchOptions {
  query: string;
  index?: number;
  matchCase?: boolean;
  matchDiacritics?: boolean;
  matchWholeWords?: boolean;
  draw?: DrawFn;
  drawOptions?: Record<string, unknown>;
}

/** Renderer aktif: `<foliate-paginator>` (reflowable) atau `<foliate-fxl>` (fixed layout). */
export interface Renderer extends HTMLElement {
  /** Hanya paginator; renderer tata letak tetap tidak menerima gaya. */
  setStyles?(styles: string | [string, string]): void;
  getContents(): { index: number; doc: Document }[];
  /** Hanya paginator. */
  readonly atStart?: boolean;
  readonly atEnd?: boolean;
  readonly scrolled?: boolean;
}

export interface ViewEventMap extends HTMLElementEventMap {
  relocate: CustomEvent<RelocateDetail>;
  load: CustomEvent<{ doc: Document; index: number }>;
  'create-overlay': CustomEvent<{ index: number }>;
  'draw-annotation': CustomEvent<{
    draw: (fn: DrawFn, options?: Record<string, unknown>) => void;
    annotation: ViewAnnotation;
    doc: Document;
    range: Range;
  }>;
  'show-annotation': CustomEvent<{ value: string; index: number; range: Range }>;
  /** Bisa dibatalkan (`preventDefault`) supaya view tidak membuka tautan sendiri. */
  'external-link': CustomEvent<{ a: HTMLAnchorElement; href_: string }>;
  link: CustomEvent<{ a: HTMLAnchorElement; href: string }>;
}

export class View extends HTMLElement {
  book: EPUB;
  renderer: Renderer;
  isFixedLayout: boolean;
  lastLocation: RelocateDetail | null;
  open(book: EPUB): Promise<void>;
  close(): void;
  init(options: { lastLocation?: string | null; showTextStart?: boolean }): Promise<void>;
  goTo(target: string | number): Promise<Resolved | undefined>;
  goToFraction(fraction: number): Promise<void>;
  goLeft(): Promise<void>;
  goRight(): Promise<void>;
  prev(distance?: number): Promise<void>;
  next(distance?: number): Promise<void>;
  getCFI(index: number, range?: Range): string;
  resolveCFI(cfi: string): Resolved;
  addAnnotation(
    annotation: ViewAnnotation,
    remove?: boolean,
  ): Promise<{ index: number; label: string } | undefined>;
  deleteAnnotation(annotation: ViewAnnotation): Promise<unknown>;
  getSectionFractions(): number[];
  search(options: SearchOptions): AsyncGenerator<SearchYield>;
  clearSearch(): void;
  deselect(): void;

  addEventListener<K extends keyof ViewEventMap>(
    type: K,
    listener: (this: View, event: ViewEventMap[K]) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof ViewEventMap>(
    type: K,
    listener: (this: View, event: ViewEventMap[K]) => unknown,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'foliate-view': View;
  }
}
