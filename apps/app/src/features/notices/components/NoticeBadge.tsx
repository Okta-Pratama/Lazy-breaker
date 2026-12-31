/** Angka di lonceng. Murni gambar: jumlahnya sudah disebut nama tombolnya. */
export function NoticeBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute -top-2 -right-2.5 min-w-[18px] rounded-full bg-sky px-1 text-center text-[11px] leading-[18px] font-semibold text-sky-foreground tabular-nums"
    >
      {count > 9 ? '9+' : count}
    </span>
  );
}
