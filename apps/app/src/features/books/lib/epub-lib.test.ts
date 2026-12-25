import { readerSettingsSchema } from '@lazy-breaker/core';
import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { TransformDataDetail, TransformLoadDetail } from '@/vendor/foliate-js/epub.js';
import { createZipLoader } from './epub-loader';
import {
  EPUB_DOCUMENT_CSP,
  guardEpubContent,
  safeResourceType,
  sanitizeEpubMarkup,
} from './epub-sanitize';
import { paginatorAttributes, readerCss, withAppTheme } from './epub-style';

const XHTML = 'application/xhtml+xml';

describe('createZipLoader (fflate untuk foliate-js)', () => {
  const zip = zipSync({
    'META-INF/container.xml': strToU8('<container/>'),
    'OEBPS/bab 1.xhtml': strToU8('<p>Halo, dunia</p>'),
    'OEBPS/img/sampul.png': new Uint8Array([137, 80, 78, 71]),
  });
  const loader = createZipLoader(zip);

  it('membaca teks UTF-8 dan ukuran asli berkas', async () => {
    expect(await loader.loadText('OEBPS/bab 1.xhtml')).toBe('<p>Halo, dunia</p>');
    expect(loader.getSize('OEBPS/bab 1.xhtml')).toBe(18);
  });

  it('membaca blob dengan tipe yang diminta', async () => {
    const blob = await loader.loadBlob('OEBPS/img/sampul.png', 'image/png');
    expect(blob?.type).toBe('image/png');
    expect(blob?.size).toBe(4);
  });

  it('berkas yang tidak ada: null dan ukuran 0', async () => {
    expect(await loader.loadText('tidak-ada.xhtml')).toBeNull();
    expect(await loader.loadBlob('tidak-ada.png')).toBeNull();
    expect(loader.getSize('tidak-ada.png')).toBe(0);
  });
});

describe('sanitizeEpubMarkup: skrip buku tidak boleh jalan di origin aplikasi', () => {
  const dirty = `<?xml version="1.0" encoding="utf-8"?>
<?xml-stylesheet type="text/xsl" href="jahat.xsl"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>Bab 1</title><base href="https://contoh.invalid/"/>
<meta http-equiv="refresh" content="0;url=javascript:alert(1)"/>
<script>alert(1)</script></head>
<body onload="alert(2)">
<p onclick="alert(3)" class="isi">Teks bab <a href="javascript:alert(4)">tautan</a>
<a href="bab2.xhtml">bab 2</a> <a href=" java&#9;script:alert(5)">spasi</a></p>
<img src="sampul.png" onerror="alert(6)" alt="JavaScript: The Good Parts"/>
<iframe src="data:text/html,x"></iframe><object data="x.swf"></object><embed src="x"/>
<svg xmlns="http://www.w3.org/2000/svg"><script>alert(7)</script>
<a><set attributeName="href" to="javascript:alert(8)"/><text>svg</text></a></svg>
</body></html>`;

  const clean = sanitizeEpubMarkup(dirty, XHTML);
  const doc = new DOMParser().parseFromString(clean, XHTML);

  it('membuang elemen berbahaya', () => {
    for (const tag of ['script', 'iframe', 'object', 'embed', 'base', 'set']) {
      expect(doc.getElementsByTagName(tag)).toHaveLength(0);
    }
    expect(doc.querySelector('meta[http-equiv="refresh"]')).toBeNull();
    expect(clean).not.toContain('xml-stylesheet');
    expect(clean).not.toMatch(/alert\(/);
  });

  it('membuang atribut on* dan URL javascript:, tetapi mempertahankan isi buku', () => {
    expect(doc.querySelector('[onload], [onclick], [onerror]')).toBeNull();
    const links = Array.from(doc.getElementsByTagName('a')).map((a) => a.getAttribute('href'));
    expect(links).toEqual([null, 'bab2.xhtml', null, null]);
    expect(doc.querySelector('p')?.getAttribute('class')).toBe('isi');
    expect(doc.querySelector('img')?.getAttribute('alt')).toBe('JavaScript: The Good Parts');
    expect(doc.body.textContent).toContain('Teks bab');
  });

  it('menaruh CSP paling depan di <head> yang melarang skrip dan jaringan', () => {
    const meta = doc.head.firstElementChild;
    expect(meta?.localName).toBe('meta');
    expect(meta?.getAttribute('http-equiv')).toBe('Content-Security-Policy');
    expect(meta?.getAttribute('content')).toBe(EPUB_DOCUMENT_CSP);
    expect(EPUB_DOCUMENT_CSP).toMatch(/^default-src 'none'/);
    expect(EPUB_DOCUMENT_CSP).not.toMatch(/script-src/);
  });

  it('dokumen tanpa <head> tetap mendapat CSP', () => {
    const result = sanitizeEpubMarkup(
      '<html xmlns="http://www.w3.org/1999/xhtml"><body><p>x</p></body></html>',
      XHTML,
    );
    const parsed = new DOMParser().parseFromString(result, XHTML);
    expect(parsed.head.firstElementChild?.getAttribute('http-equiv')).toBe(
      'Content-Security-Policy',
    );
  });

  it('HTML biasa dibersihkan dan tetap HTML', () => {
    const result = sanitizeEpubMarkup(
      '<html><head></head><body><p onmouseover="x()">Hai</p><script>x()</script></body></html>',
      'text/html',
    );
    expect(result.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(result).not.toMatch(/onmouseover|<script/);
    expect(result).toContain('Content-Security-Policy');
  });

  it('SVG dibersihkan tanpa meta CSP', () => {
    const result = sanitizeEpubMarkup(
      '<svg xmlns="http://www.w3.org/2000/svg" onload="x()"><script>x()</script><rect/></svg>',
      'image/svg+xml',
    );
    expect(result).not.toMatch(/onload|<script|meta/);
    expect(result).toContain('<rect');
  });
});

describe('guardEpubContent', () => {
  function emit<T>(target: EventTarget, type: string, detail: T): T {
    target.dispatchEvent(new CustomEvent(type, { detail }));
    return detail;
  }

  it('file JavaScript di dalam EPUB tidak dimuat', () => {
    const target = new EventTarget();
    guardEpubContent(target);
    const script = emit<TransformLoadDetail>(target, 'load', {
      type: 'application/javascript',
      isScript: true,
      allow: true,
    });
    const image = emit<TransformLoadDetail>(target, 'load', {
      type: 'image/png',
      isScript: false,
      allow: true,
    });
    expect(script.allow).toBe(false);
    expect(image.allow).toBe(true);
  });

  it('markup dibersihkan sebelum jadi blob; tipe aktif lain disajikan sebagai teks', async () => {
    const target = new EventTarget();
    guardEpubContent(target);
    const page = emit<TransformDataDetail>(target, 'data', {
      data: '<html xmlns="http://www.w3.org/1999/xhtml"><body onload="x()"><p>Hai</p></body></html>',
      type: XHTML,
      name: 'bab.xhtml',
    });
    expect(await page.data).not.toContain('onload');

    const xml = emit<TransformDataDetail>(target, 'data', {
      data: '<x/>',
      type: 'text/xml',
      name: 'data.xml',
    });
    expect(xml.type).toBe('text/plain');
  });

  it('gambar, font, CSS, dan media tetap tipenya', () => {
    for (const type of ['image/png', 'image/jpeg', 'font/woff2', 'text/css', 'audio/mpeg']) {
      expect(safeResourceType(type)).toBe(type);
    }
    expect(safeResourceType('application/vnd.ms-opentype')).toBe('application/vnd.ms-opentype');
    expect(safeResourceType('application/x-dtbook+xml')).toBe('text/plain');
    expect(safeResourceType('text/xsl')).toBe('text/plain');
  });
});

describe('readerCss & paginatorAttributes (pengaturan baca)', () => {
  const saved = readerSettingsSchema.parse({});
  const defaults = withAppTheme(saved, false);

  it('tema mengikuti aplikasi sampai pembaca memilih sendiri', () => {
    expect(withAppTheme(saved, true).theme).toBe('dark');
    expect(withAppTheme({ ...saved, theme: 'light' }, true).theme).toBe('light');
  });

  it('default: ukuran 100%, font penerbit tidak diganti, warna penerbit dibiarkan', () => {
    const css = readerCss(defaults);
    expect(css).toContain('font-size: 100% !important');
    expect(css).toContain('line-height: 1.5 !important');
    expect(css).not.toContain('font-family');
    expect(css).not.toContain('color: inherit !important');
  });

  it('tema gelap memaksa warna teks dan latar; font serif mengganti font buku', () => {
    const css = readerCss({
      ...defaults,
      theme: 'dark',
      fontFamily: 'serif',
      fontSize: 130,
      lineHeight: 1.8,
    });
    expect(css).toContain('color-scheme: dark');
    expect(css).toContain('background: #1c1c1c !important');
    expect(css).toContain('color: inherit !important');
    expect(css).toMatch(/font-family: Georgia[^;]*!important/);
    expect(css).toContain('font-size: 130% !important');
    expect(css).toContain('line-height: 1.8 !important');
  });

  it('mode gulir dan margin lebar diteruskan ke paginator', () => {
    expect(paginatorAttributes({ ...defaults, flow: 'scrolled', margin: 'wide' })).toMatchObject({
      flow: 'scrolled',
      gap: '12%',
    });
    expect(paginatorAttributes(defaults)).toMatchObject({ flow: 'paginated', gap: '7%' });
  });
});
