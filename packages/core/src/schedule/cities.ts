import type { GeoPoint } from './prayer';

/**
 * Kota besar Indonesia untuk waktu sholat tanpa GPS dan nama lokasi tanpa internet. Koordinat pusat
 * kota dibulatkan; selisih 0,1° hanya menggeser waktu sholat kurang dari setengah menit.
 */
export interface City extends GeoPoint {
  name: string;
}

const DATA: ReadonlyArray<readonly [name: string, latitude: number, longitude: number]> = [
  ['Ambon', -3.7, 128.18],
  ['Balikpapan', -1.24, 116.85],
  ['Banda Aceh', 5.55, 95.32],
  ['Bandar Lampung', -5.43, 105.26],
  ['Bandung', -6.91, 107.61],
  ['Banjarmasin', -3.32, 114.59],
  ['Banyuwangi', -8.22, 114.37],
  ['Batam', 1.13, 104.05],
  ['Bekasi', -6.24, 107.0],
  ['Bengkulu', -3.8, 102.27],
  ['Bogor', -6.6, 106.8],
  ['Bukittinggi', -0.31, 100.37],
  ['Cilacap', -7.73, 109.01],
  ['Cilegon', -6.0, 106.05],
  ['Cirebon', -6.71, 108.56],
  ['Denpasar', -8.65, 115.22],
  ['Depok', -6.4, 106.82],
  ['Garut', -7.23, 107.91],
  ['Gorontalo', 0.54, 123.06],
  ['Jakarta', -6.2, 106.82],
  ['Jambi', -1.61, 103.61],
  ['Jayapura', -2.53, 140.72],
  ['Jember', -8.17, 113.7],
  ['Karawang', -6.3, 107.3],
  ['Kediri', -7.82, 112.02],
  ['Kendari', -3.97, 122.51],
  ['Kupang', -10.17, 123.61],
  ['Lhokseumawe', 5.18, 97.15],
  ['Madiun', -7.63, 111.52],
  ['Magelang', -7.48, 110.22],
  ['Makassar', -5.14, 119.42],
  ['Malang', -7.98, 112.63],
  ['Mamuju', -2.68, 118.89],
  ['Manado', 1.49, 124.84],
  ['Manokwari', -0.86, 134.06],
  ['Mataram', -8.58, 116.12],
  ['Medan', 3.59, 98.67],
  ['Merauke', -8.5, 140.4],
  ['Nabire', -3.36, 135.5],
  ['Padang', -0.95, 100.35],
  ['Palangka Raya', -2.21, 113.92],
  ['Palembang', -2.99, 104.76],
  ['Palu', -0.9, 119.87],
  ['Pangkalpinang', -2.13, 106.11],
  ['Parepare', -4.01, 119.62],
  ['Pekalongan', -6.89, 109.68],
  ['Pekanbaru', 0.51, 101.45],
  ['Pematangsiantar', 2.96, 99.06],
  ['Pontianak', -0.03, 109.34],
  ['Probolinggo', -7.75, 113.22],
  ['Purwokerto', -7.42, 109.24],
  ['Samarinda', -0.5, 117.15],
  ['Semarang', -6.99, 110.42],
  ['Serang', -6.12, 106.15],
  ['Sidoarjo', -7.45, 112.72],
  ['Sorong', -0.88, 131.25],
  ['Sukabumi', -6.92, 106.93],
  ['Surabaya', -7.26, 112.75],
  ['Surakarta (Solo)', -7.57, 110.83],
  ['Tangerang', -6.18, 106.63],
  ['Tanjungpinang', 0.92, 104.45],
  ['Tarakan', 3.3, 117.63],
  ['Tasikmalaya', -7.33, 108.22],
  ['Tegal', -6.87, 109.14],
  ['Ternate', 0.79, 127.38],
  ['Timika', -4.55, 136.89],
  ['Yogyakarta', -7.8, 110.37],
];

export const CITIES: readonly City[] = DATA.map(([name, latitude, longitude]) => ({
  name,
  latitude,
  longitude,
}));

const EARTH_KM = 6371;
const rad = (deg: number) => (deg * Math.PI) / 180;

function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

/** Kota terdekat dalam `maxKm`; `null` jika terlalu jauh untuk disebut namanya. */
export function nearestCity(point: GeoPoint, maxKm = 60): City | null {
  let best: { city: City; km: number } | null = null;
  for (const city of CITIES) {
    const km = distanceKm(point, city);
    if (km <= maxKm && (!best || km < best.km)) best = { city, km };
  }
  return best?.city ?? null;
}
