// Lazy Breaker: deklarasi tipe untuk overlayer.js upstream. Lihat README.md.

export type DrawFn = (rects: DOMRectList, options?: Record<string, unknown>) => SVGElement;

export class Overlayer {
  static highlight: DrawFn;
  static outline: DrawFn;
  static underline: DrawFn;
  static strikethrough: DrawFn;
  static squiggly: DrawFn;
}
