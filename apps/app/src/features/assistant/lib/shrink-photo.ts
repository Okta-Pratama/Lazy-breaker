import { blobToDataUrl } from '@lazy-breaker/db';

/** DeepSeek mengecilkan foto yang lebih besar dari ini, jadi sisanya hanya kuota internet terbuang. */
const MAX_PIXELS = 1300 * 1300;
/** Struk panjang tetap terbaca, tetapi tidak sampai ribuan piksel. */
const MAX_SIDE = 2600;

/** Ukuran foto sesudah dikecilkan; perbandingan sisinya tetap. */
export function fitPhoto(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(
    1,
    Math.sqrt(MAX_PIXELS / (width * height)),
    MAX_SIDE / Math.max(width, height),
  );
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Kecilkan di perangkat sebelum dikirim. Menulis ulang fotonya juga membuang lokasi di dalamnya. */
export async function shrinkPhoto(file: Blob): Promise<string> {
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const size = fitPhoto(image.width, image.height);
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung');
  // JPEG tidak punya transparansi: tanpa latar, bagian transparan menjadi hitam.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.drawImage(image, 0, 0, size.width, size.height);
  image.close();
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Foto gagal diproses'))),
      'image/jpeg',
      0.8,
    );
  });
  return blobToDataUrl(blob, 'image/jpeg');
}
