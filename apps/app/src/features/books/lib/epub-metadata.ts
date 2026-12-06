import { unzipSync } from 'fflate';
import type { BookMetadata } from './metadata';

const decoder = new TextDecoder();

function readEntry(zip: Uint8Array, name: string): Uint8Array | null {
  // Filter supaya hanya file yang dibutuhkan yang didekompresi (EPUB bisa puluhan MB).
  const files = unzipSync(zip, { filter: (file) => file.name === name });
  return files[name] ?? null;
}

function parseXml(bytes: Uint8Array): Document {
  return new DOMParser().parseFromString(decoder.decode(bytes), 'application/xml');
}

/** Cari elemen berdasarkan nama lokal, tanpa peduli prefiks namespace (dc:title, opf:meta). */
function byLocalName(root: Document | Element, name: string): Element[] {
  return Array.from(root.getElementsByTagName('*')).filter((el) => el.localName === name);
}

function resolvePath(base: string, href: string): string {
  const dir = base.includes('/') ? base.slice(0, base.lastIndexOf('/') + 1) : '';
  const parts: string[] = [];
  for (const part of (dir + decodeURIComponent(href)).split('/')) {
    if (part === '..') parts.pop();
    else if (part !== '.' && part !== '') parts.push(part);
  }
  return parts.join('/');
}

/**
 * Judul, penulis, dan sampul dari EPUB (07 §3.1): container.xml → paket OPF → metadata Dublin Core.
 * Sampul dicari dari EPUB 3 (`properties="cover-image"`) lalu EPUB 2 (`<meta name="cover">`).
 */
export function readEpubMetadata(zip: Uint8Array): BookMetadata {
  const container = readEntry(zip, 'META-INF/container.xml');
  if (!container) throw new Error('Bukan EPUB: META-INF/container.xml tidak ada');
  const opfPath = byLocalName(parseXml(container), 'rootfile')[0]?.getAttribute('full-path');
  if (!opfPath) throw new Error('EPUB tanpa paket OPF');
  const opfBytes = readEntry(zip, opfPath);
  if (!opfBytes) throw new Error(`Paket OPF ${opfPath} tidak ditemukan`);
  const opf = parseXml(opfBytes);

  const text = (name: string) => byLocalName(opf, name)[0]?.textContent.trim() || null;
  const items = byLocalName(opf, 'item');
  const coverId = byLocalName(opf, 'meta')
    .find((m) => m.getAttribute('name') === 'cover')
    ?.getAttribute('content');
  const coverItem =
    items.find((i) => (i.getAttribute('properties') ?? '').split(/\s+/).includes('cover-image')) ??
    items.find((i) => coverId && i.getAttribute('id') === coverId);

  let cover: Blob | null = null;
  const href = coverItem?.getAttribute('href');
  const type = coverItem?.getAttribute('media-type') ?? '';
  if (href && /^image\/(jpeg|png|webp)$/.test(type)) {
    const bytes = readEntry(zip, resolvePath(opfPath, href));
    if (bytes) cover = new Blob([new Uint8Array(bytes)], { type });
  }

  return {
    title: text('title'),
    author: text('creator'),
    language: text('language'),
    totalPages: null,
    cover,
  };
}
