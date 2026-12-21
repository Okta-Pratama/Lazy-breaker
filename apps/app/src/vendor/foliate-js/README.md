# foliate-js (vendored)

Mesin render EPUB untuk reader Buku (07 §3.2). Disalin dari repo resmi, **bukan** dari npm:
paket npm `foliate-js` diterbitkan pihak ketiga (lihat Log Keputusan di `AllInThis/About.md`).

|         |                                                                                |
| ------- | ------------------------------------------------------------------------------ |
| Sumber  | https://github.com/johnfactotum/foliate-js                                     |
| Commit  | `78914aef4466eb960965702401634c2cb348e9b1` (branch `main`, diambil 2026-12-06) |
| Lisensi | MIT, lihat `LICENSE`                                                           |

## File upstream (tidak diubah sama sekali)

SHA-256 harus sama dengan file di commit di atas (dihitung dari isi berakhiran baris LF, seperti tersimpan di git;
checkout Windows dengan `core.autocrlf=true` mengubahnya menjadi CRLF di folder kerja):

```
e0093af921feb03bb58fb51aeedc321fa108a4158d215f6913ecf7925415c945  view.js
dfe347495039e9b5991478986ec6b7713cf9efbcd8f475a77ef7b967c5176298  epub.js
e1a688ad5c84bf31f33cef467f92c7a6d060a0f17ec37c1d3c048e9c7b1cf645  epubcfi.js
51cec81572d5d182e231fe68ce9c3b5489a0976b36172060516336ba893565ea  paginator.js
7aee1d15d8e0479b8a6c59a20304b250dafc4c7dc158147a2b2c6bed9e180b4c  fixed-layout.js
d3d3396e3083277ccbd4f17c407621159b22a407107e43ce75ca3014578094fb  overlayer.js
544f5e90babc0cb31c5caf971a5f06dd6249ec06600cb62f672fa7179811fde1  progress.js
31e846bdc095a645de0e94f7baa2c9e136561a363a2f774d4032e72cfa1fb0ef  search.js
4ad740ab6142b5be428700ef4d270253cef6649cf6e047ae7d2698a7aec65e92  text-walker.js
```

## File milik Lazy Breaker

- `*.d.ts`: deklarasi tipe TypeScript untuk API yang dipakai aplikasi (upstream tidak punya tipe).
- Stub `comic-book.js`, `fb2.js`, `mobi.js`, `pdf.js`, `tts.js`, `vendor/zip.js`, `vendor/fflate.js`:
  `view.js` mengimpor modul-modul ini secara dinamis untuk format selain EPUB. Lazy Breaker hanya
  membawa EPUB (PDF memakai react-pdf), jadi stub ini cukup agar build berhasil; isinya hanya
  melempar error. Aplikasi tidak pernah memanggil `makeBook()`: file EPUB dibuka lewat
  `features/books/lib/epub-loader.ts` (fflate) lalu objek buku diberikan ke `view.open()`.

## Keamanan

EPUB bisa berisi JavaScript, dan iframe foliate memakai `sandbox="allow-same-origin allow-scripts"`
(README upstream, bagian Security). Skrip dari buku **tidak boleh** jalan di origin aplikasi
(bisa membaca sesi login). Penjaganya ada di `features/books/lib/epub-sanitize.ts`, dipasang
lewat `book.transformTarget` sebelum `view.open()`:

1. File JavaScript di dalam EPUB tidak pernah dimuat.
2. Setiap dokumen (X)HTML/SVG dibersihkan: `<script>`, iframe/object/embed, atribut `on*`,
   URL `javascript:`, dan stylesheet XSLT dibuang.
3. Setiap dokumen (X)HTML mendapat `<meta http-equiv="Content-Security-Policy">` yang melarang
   semua skrip dan permintaan jaringan.
4. Sumber daya bertipe lain yang bukan gambar/font/CSS/media disajikan sebagai `text/plain`.

## Cara memperbarui

1. Unduh tarball commit baru dari GitHub ke folder sementara, baca perubahannya (`git diff`).
2. Salin hanya file di daftar "File upstream", perbarui commit dan SHA-256 di atas.
3. Jika `view.js` mengimpor modul baru, tambahkan stub-nya.
4. Jalankan `pnpm verify` dan uji reader EPUB di browser (termasuk EPUB uji berisi skrip).
