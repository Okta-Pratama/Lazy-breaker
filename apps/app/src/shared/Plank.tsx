/**
 * Papan rak di bawah satu benda (About #273). Tiap potongan membentang jauh ke kanan dan dipotong
 * oleh raknya (`SHELF_CLASS`), jadi baris yang tidak penuh pun raknya tetap utuh sampai tepi.
 */
export function Plank() {
  return (
    <span
      aria-hidden="true"
      className="relative block h-3 shrink-0 before:absolute before:inset-y-0 before:-left-4 before:w-screen before:bg-linear-to-b before:from-wood before:from-42% before:to-wood-dark before:to-42%"
    />
  );
}
