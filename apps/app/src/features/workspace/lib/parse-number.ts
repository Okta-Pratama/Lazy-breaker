/** Angka dengan koma atau titik desimal; `null` = bukan angka. */
export function parseNumber(text: string): number | null {
  const cleaned = text.trim().replace(',', '.');
  const value = Number(cleaned);
  return cleaned === '' || !Number.isFinite(value) ? null : value;
}
