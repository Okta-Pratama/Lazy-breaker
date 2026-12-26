/**
 * Pembagian satu pemasukan ke pos-pos (12 §3). Rupiah selalu bilangan bulat; hasilnya dijumlah
 * selalu sama persis dengan pemasukan (metode sisa terbesar).
 *
 * Urutan per tingkat (tingkat atas, lalu anak-anak tiap induk dengan jatah induknya):
 * 1. `fixed` menurut `priority` (kecil dulu). Kurang → bagian sebagian + dicatat di `shortfall`.
 * 2. Sisa dibagi ke `percent` (basis poin, 5000 = 50%).
 * 3. `remainder` (paling banyak satu per tingkat) menerima sisa setelah persen.
 * Sisa yang tidak punya tujuan: di tingkat atas → `unallocated` (sisa uang umum); di sub-pos →
 * tetap di induknya.
 */

export interface AllocPocket {
  id: string;
  parentId: string | null;
  rule: 'fixed' | 'percent' | 'remainder';
  /** fixed: rupiah · percent: basis poin · remainder: 0 */
  value: number;
  priority: number;
}

export interface AllocationResult {
  /** Rupiah per pos. Induk berisi jatah totalnya (termasuk bagian anak-anaknya). */
  allocation: Record<string, number>;
  /** Pos fixed yang tidak terisi penuh: kekurangannya. */
  shortfall: Record<string, number>;
  /** Bagian yang tidak masuk pos mana pun (hanya terjadi tanpa pos persen/sisa). */
  unallocated: number;
}

export interface RuleIssue {
  code: 'percent_total' | 'percent_over' | 'remainder_many';
  parentId: string | null;
  total: number;
}

const FULL = 10_000;

const byPriority = (a: AllocPocket, b: AllocPocket) =>
  a.priority - b.priority || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

function groups(pockets: readonly AllocPocket[]): Map<string | null, AllocPocket[]> {
  const map = new Map<string | null, AllocPocket[]>();
  for (const pocket of pockets) {
    const list = map.get(pocket.parentId) ?? [];
    list.push(pocket);
    map.set(pocket.parentId, list);
  }
  return map;
}

/**
 * Validasi aturan (juga dipakai formulir "Atur aturan"): persen tingkat atas wajib tepat 100%
 * kecuali ada pos `remainder` (maka ≤ 100%); persen sub-pos ≤ 100%; maksimal satu `remainder`
 * per tingkat.
 */
export function validateRules(pockets: readonly AllocPocket[]): RuleIssue[] {
  const issues: RuleIssue[] = [];
  for (const [parentId, siblings] of groups(pockets)) {
    const percent = siblings.filter((s) => s.rule === 'percent');
    const total = percent.reduce((sum, s) => sum + s.value, 0);
    const remainders = siblings.filter((s) => s.rule === 'remainder').length;
    if (remainders > 1) issues.push({ code: 'remainder_many', parentId, total: remainders });
    if (parentId === null && percent.length > 0 && remainders === 0 && total !== FULL) {
      issues.push({ code: 'percent_total', parentId, total });
    } else if (total > FULL) {
      issues.push({ code: 'percent_over', parentId, total });
    }
  }
  return issues;
}

/** Bagian persen dengan sisa terbesar; total = floor(rest × Σpersen / 100%). */
function percentShares(rest: number, pockets: readonly AllocPocket[]): Map<string, number> {
  const restBig = BigInt(rest);
  const totalBp = pockets.reduce((sum, p) => sum + p.value, 0);
  const target = Number((restBig * BigInt(totalBp)) / BigInt(FULL));
  const parts = pockets.map((pocket) => {
    const exact = restBig * BigInt(pocket.value);
    return {
      pocket,
      base: Number(exact / BigInt(FULL)),
      fraction: Number(exact % BigInt(FULL)),
    };
  });
  let left = target - parts.reduce((sum, part) => sum + part.base, 0);
  const order = [...parts].sort(
    (a, b) => b.fraction - a.fraction || byPriority(a.pocket, b.pocket),
  );
  for (const part of order) {
    if (left <= 0) break;
    part.base += 1;
    left -= 1;
  }
  return new Map(parts.map((part) => [part.pocket.id, part.base]));
}

export function allocate(
  amount: number,
  pockets: readonly AllocPocket[],
  options: { alreadyAllocated?: Readonly<Record<string, number>> } = {},
): AllocationResult {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new RangeError('Pemasukan harus bilangan bulat rupiah > 0');
  }
  const issues = validateRules(pockets);
  if (issues.length > 0)
    throw new Error(`Aturan tidak valid: ${issues.map((i) => i.code).join(', ')}`);

  const already = options.alreadyAllocated ?? {};
  const tree = groups(pockets);
  const allocation: Record<string, number> = {};
  const shortfall: Record<string, number> = {};

  /** Membagi `total` ke anak-anak `parentId`; mengembalikan yang tidak terbagi. */
  const split = (parentId: string | null, total: number): number => {
    const siblings = [...(tree.get(parentId) ?? [])].sort(byPriority);
    let rest = total;
    for (const pocket of siblings.filter((s) => s.rule === 'fixed')) {
      const need = Math.max(0, pocket.value - (already[pocket.id] ?? 0));
      const given = Math.min(need, rest);
      allocation[pocket.id] = given;
      if (given < need) shortfall[pocket.id] = need - given;
      rest -= given;
    }
    const percent = siblings.filter((s) => s.rule === 'percent');
    if (percent.length > 0) {
      for (const [id, share] of percentShares(rest, percent)) allocation[id] = share;
      rest -= percent.reduce((sum, p) => sum + (allocation[p.id] ?? 0), 0);
    }
    const remainder = siblings.find((s) => s.rule === 'remainder');
    if (remainder) {
      allocation[remainder.id] = rest;
      rest = 0;
    }
    for (const pocket of siblings) {
      if (tree.has(pocket.id)) split(pocket.id, allocation[pocket.id] ?? 0);
    }
    return rest;
  };

  const unallocated = split(null, amount);
  return { allocation, shortfall, unallocated };
}

/** Pecahan terkecil yang masih enak dibaca: satu persen. */
const SHARE_STEP = 100;

/**
 * "Sesuaikan yang lain": pos `keepId` (yang baru diubah) tetap, dan pos persen lain di tingkat yang
 * sama diskalakan sampai jumlahnya tepat 100%, supaya pengguna tidak menghitung sendiri.
 */
export function balanceShares(
  shares: readonly { id: string; value: number }[],
  keepId: string | null,
): Record<string, number> {
  const kept = shares.find((s) => s.id === keepId);
  const others = shares.filter((s) => s !== kept);
  if (others.length === 0) return kept ? { [kept.id]: FULL } : {};
  const keep = kept ? Math.min(FULL, Math.max(0, kept.value)) : 0;
  const rest = FULL - keep;
  const total = others.reduce((sum, s) => sum + s.value, 0);
  const parts = others.map((s) => {
    const exact = total > 0 ? (s.value * rest) / total : rest / others.length;
    const base = Math.floor(exact / SHARE_STEP) * SHARE_STEP;
    return { id: s.id, base, fraction: exact - base };
  });
  let left = rest - parts.reduce((sum, part) => sum + part.base, 0);
  for (const part of [...parts].sort((a, b) => b.fraction - a.fraction)) {
    if (left <= 0) break;
    const add = Math.min(SHARE_STEP, left);
    part.base += add;
    left -= add;
  }
  return Object.fromEntries([
    ...(kept ? [[kept.id, keep] as const] : []),
    ...parts.map((part) => [part.id, part.base] as const),
  ]);
}
