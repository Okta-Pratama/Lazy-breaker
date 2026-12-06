/**
 * PDF uji kecil buatan sendiri (bukan buku orang, jadi aman dibagikan di katalog uji).
 * Ditulis manual tanpa library: satu halaman = satu stream teks Helvetica.
 */
export function makeTestPdf(opts: { title: string; author: string; pages: number }): Buffer {
  const escape = (s: string) => s.replace(/[\\()]/g, (c) => `\\${c}`);
  const objects: string[] = [];
  const pageObjects: number[] = [];
  // 1 katalog, 2 daftar halaman, 3 font, 4 info; halaman mulai dari objek 5.
  for (let n = 1; n <= opts.pages; n++) {
    const lines = [
      `Halaman ${n}: ${opts.title}`,
      `Kata kunci menara${n} ada di halaman ini.`,
      ...Array.from({ length: 14 }, (_, i) => `Baris isi nomor ${i + 1} untuk membaca sejenak.`),
    ];
    const content = ['BT', '/F1 14 Tf', '60 760 Td', '18 TL']
      .concat(
        lines.map((l) => `(${escape(l)}) Tj T*`),
        'ET',
      )
      .join('\n');
    const pageId = 5 + (n - 1) * 2;
    pageObjects.push(pageId);
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ` +
      `/Resources << /Font << /F1 3 0 R >> >> /Contents ${pageId + 1} 0 R >>`;
    objects[pageId + 1] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  }
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] =
    `<< /Type /Pages /Kids [${pageObjects.map((id) => `${id} 0 R`).join(' ')}] ` +
    `/Count ${opts.pages} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  objects[4] = `<< /Title (${escape(opts.title)}) /Author (${escape(opts.author)}) >>`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets.push(pdf.length);
    pdf += `${id} 0 obj\n${objects[id] ?? ''}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R /Info 4 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}
