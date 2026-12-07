/**
 * Slug jenis aktivitas buatan pengguna (`^[a-z0-9-]{2,40}$`, unik per pengguna). Slug dipakai
 * pengaturan (mis. `workspaceCountsAs`), jadi dibuat sekali dari nama dan tidak ikut berubah.
 */
export function slugFromName(name: string, existing: readonly string[]): string {
  let base = name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  if (base.length < 2) base = `jenis${base ? `-${base}` : ''}`;
  const taken = new Set(existing);
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) {
    const suffix = `-${String(n)}`;
    const candidate = `${base.slice(0, 40 - suffix.length).replace(/-+$/, '')}${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
}
