import type { TransformDataDetail, TransformLoadDetail } from '@/vendor/foliate-js/epub.js';

/**
 * Penjaga konten EPUB. Iframe foliate-js berbagi origin dengan aplikasi
 * (`sandbox="allow-same-origin allow-scripts"`), jadi skrip di dalam buku bisa membaca sesi
 * login jika dibiarkan. Tiga lapis: file JS tidak dimuat, markup dibersihkan, dan dokumen
 * (X)HTML diberi CSP yang melarang skrip serta permintaan jaringan.
 */

const XHTML_NS = 'http://www.w3.org/1999/xhtml';
const MARKUP_TYPES = new Set(['application/xhtml+xml', 'text/html', 'image/svg+xml']);

/** Tipe yang tidak bisa menjalankan skrip saat dimuat sebagai blob. */
const PASSIVE_TYPE =
  /^(image\/(?!svg)|font\/|audio\/|video\/|text\/css$|application\/(font-|x-font|vnd\.ms-opentype$|octet-stream$))/i;

/** Elemen yang bisa menjalankan kode, memuat dokumen lain, atau mengubah alamat dasar. */
const BLOCKED_ELEMENTS = new Set([
  'script',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'portal',
  'base',
]);

/** Animasi SVG yang bisa menyetel href menjadi `javascript:` lewat `values`. */
const ANIMATION_ELEMENTS = new Set(['set', 'animate', 'animatetransform', 'animatemotion']);

/** Atribut yang berisi URL (termasuk nilai animasi SVG). */
const URL_ATTRIBUTES = new Set([
  'href',
  'src',
  'srcset',
  'action',
  'formaction',
  'data',
  'poster',
  'background',
  'to',
  'from',
  'by',
  'values',
]);

const DANGEROUS_URL = /^(javascript|vbscript):|^data:(text\/html|application\/xhtml)/i;
// Karakter kontrol dibuang dulu karena browser mengabaikannya (mis. "java\tscript:").
// eslint-disable-next-line no-control-regex -- memang mencari karakter kontrol
const IGNORED_URL_CHARS = /[\s\u0000-\u001f]+/g;

/**
 * Hanya gambar/font/media dari blob atau data: yang boleh; skrip dan jaringan diblokir.
 * `'unsafe-inline'` untuk gaya diperlukan: paginator dan pengaturan baca menyuntik `<style>`.
 */
export const EPUB_DOCUMENT_CSP =
  "default-src 'none'; style-src blob: data: 'unsafe-inline'; img-src blob: data:; " +
  'font-src blob: data:; media-src blob: data:';

function isDangerousAttribute(attr: Attr): boolean {
  const name = attr.localName.toLowerCase();
  if (name.startsWith('on')) return true;
  if (!URL_ATTRIBUTES.has(name)) return false;
  return DANGEROUS_URL.test(attr.value.replace(IGNORED_URL_CHARS, ''));
}

function insertCsp(doc: Document): void {
  const root = doc.documentElement;
  // Elemen XHTML dibuat dengan namespace eksplisit: dokumen XML tidak memberi namespace otomatis.
  // `doc.head` bertipe tidak-null di lib.dom padahal bisa null; cari langsung.
  let head = doc.getElementsByTagNameNS(XHTML_NS, 'head')[0];
  if (!head) {
    head = doc.createElementNS(XHTML_NS, 'head');
    root.prepend(head);
  }
  const meta = doc.createElementNS(XHTML_NS, 'meta');
  meta.setAttribute('http-equiv', 'Content-Security-Policy');
  meta.setAttribute('content', EPUB_DOCUMENT_CSP);
  // Paling depan: CSP hanya berlaku untuk elemen yang diurai setelahnya.
  head.prepend(meta);
}

/** Membersihkan satu dokumen (X)HTML/SVG dari buku. */
export function sanitizeEpubMarkup(markup: string, type: string): string {
  const parser = new DOMParser();
  let doc = parser.parseFromString(markup, type as DOMParserSupportedType);
  if (doc.querySelector('parsererror') && type !== 'text/html') {
    doc = parser.parseFromString(markup, 'text/html');
  }

  // <?xml-stylesheet type="text/xsl"?> bisa menyusun ulang dokumen (dan memasukkan skrip).
  for (const node of Array.from(doc.childNodes)) {
    if (node.nodeType !== Node.PROCESSING_INSTRUCTION_NODE) continue;
    if (/xsl/i.test((node as ProcessingInstruction).data)) node.remove();
  }

  for (const el of Array.from(doc.getElementsByTagName('*'))) {
    const name = el.localName.toLowerCase();
    const removeElement =
      BLOCKED_ELEMENTS.has(name) ||
      (name === 'meta' && el.hasAttribute('http-equiv')) ||
      (ANIMATION_ELEMENTS.has(name) && /href/i.test(el.getAttribute('attributeName') ?? ''));
    if (removeElement) {
      el.remove();
      continue;
    }
    for (const attr of Array.from(el.attributes)) {
      if (isDangerousAttribute(attr)) el.removeAttributeNode(attr);
    }
  }

  if (type !== 'image/svg+xml') insertCsp(doc);
  // Hasil harus cocok dengan tipe blob yang tidak berubah: XHTML yang tadinya gagal diurai
  // tetap ditulis ulang sebagai XML yang sah oleh XMLSerializer.
  if (type === 'text/html') return `<!DOCTYPE html>${doc.documentElement.outerHTML}`;
  return new XMLSerializer().serializeToString(doc);
}

/** Tipe blob yang aman untuk sumber daya selain markup; selain itu disajikan sebagai teks. */
export function safeResourceType(type: string): string {
  return PASSIVE_TYPE.test(type) || MARKUP_TYPES.has(type) ? type : 'text/plain';
}

/** Memasang penjaga pada `book.transformTarget`. Harus sebelum `view.open(book)`. */
export function guardEpubContent(target: EventTarget): void {
  target.addEventListener('load', (event) => {
    const detail = (event as CustomEvent<TransformLoadDetail>).detail;
    if (detail.isScript) detail.allow = false;
  });
  target.addEventListener('data', (event) => {
    const detail = (event as CustomEvent<TransformDataDetail>).detail;
    const { type } = detail;
    if (MARKUP_TYPES.has(type)) {
      detail.data = Promise.resolve(detail.data)
        .then((data) => (typeof data === 'string' ? data : data.text()))
        .then((text) => sanitizeEpubMarkup(text, type));
    } else {
      detail.type = safeResourceType(type);
    }
  });
}
