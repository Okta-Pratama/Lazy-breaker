/**
 * Pembaca kalimat uang yang sederhana ("makan 25rb"), supaya catatan sehari-hari tidak memakai AI
 * maupun jatahnya. Yang meragukan sengaja dikembalikan `null`: lebih baik AI yang membaca daripada
 * salah menebak.
 */
import { addDays, type LocalDay } from '../time';
import { isDraftDay, lastDayOfMonthNumber, MAX_DRAFT_AMOUNT, type MoneyDraft } from './draft';

export interface SentencePocket {
  id: string;
  name: string;
}

export interface SentenceContext {
  today: LocalDay;
  pockets: readonly SentencePocket[];
  /** Catatan lama: keperluan yang sama masuk ke pos yang sama. */
  known?: readonly { note: string; pocketId: string }[];
}

const MAX_LENGTH = 100;

const AMOUNT =
  /(?<![\d.,/])(rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+|\d+(?:[.,]\d{1,2})?)(?:\s*(ribu|rb|k|juta|jt)(?![a-z]))?(?![\d/])/gi;

const UNSURE =
  /\?|\d\s*\/\s*\d|\b(?:hapus|ubah|ganti|batal\w*|besok|nanti|depan|ingat\w*|h?utang\w*|pinjam\w*|piutang|cicil\w*|transfer|tf|tarik|pindah\w*|na?bung\w*|tabung\w*|jadwal\w*|senin|selasa|rabu|kamis|jum'?at|sabtu|minggu|bulan|tahun|monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month|year|tomorrow|delete|change|borrow\w*|lent|save|debt)\b|\d\s*(?:jan|feb|mar|apr|mei|may|jun|jul|agu|aug|sep|okt|oct|nov|des|dec)/i;

const IN =
  /\b(?:gaji|gajian|masuk|terima|diterima|menerima|dapat|dapet|bonus|thr|dibayar|salary|received|got|income)\b/i;
const OUT =
  /\b(?:bayar|beli|belanja|jajan|makan|sarapan|isi|tiket|biaya|ongkos|ongkir|keluar|paid|pay|bought|buy|lunch|dinner|breakfast)\b/i;
const SALARY = /\b(?:gaji|gajian|salary)\b/i;

const NUMBER_WORDS =
  /\b(?:ribu|juta|se(?:ribu|ratus|juta|puluh)|ratus|puluh|goceng|ceban|gocap|cepek|gopek|hundred|thousand|million)\b/i;

/** Kata sehari-hari → nama pos yang biasa dipakai untuk itu. */
const TOPICS: readonly { words: RegExp; pocket: RegExp }[] = [
  {
    words:
      /\b(?:makan\w*|minum\w*|sarapan|kopi|ngopi|jajan|bakso|nasi|ayam|mie|snack|roti|teh|galon|sayur|beras|telur|lunch|dinner|breakfast|coffee|groceries)\b/i,
    pocket: /makan|dapur|food|meal|jajan/i,
  },
  {
    words:
      /\b(?:bensin|parkir|ojek|ojol|gojek|grab|gocar|goride|tol|kereta|krl|mrt|bus|bis|angkot|taksi|servis motor|fuel|parking|train|taxi)\b/i,
    pocket: /transport|bensin|kendaraan|jalan/i,
  },
  {
    words:
      /\b(?:kos|kost|kontrakan|sewa|listrik|token|pln|air|pdam|wifi|internet|pulsa|kuota|bpjs|iuran|rent|electricity)\b/i,
    pocket: /tagihan|bill|rutin/i,
  },
  {
    words: /\b(?:sedekah|infaq|infak|zakat|donasi|amal|charity)\b/i,
    pocket: /sedekah|donasi|charity|zakat/i,
  },
  {
    words: /\b(?:nonton|bioskop|game|netflix|spotify|baju|sepatu|skincare|movie)\b/i,
    pocket: /keinginan|hiburan|want|fun/i,
  },
];

const CORRECTION =
  /\b(?:(?:se)?harusnya|bukan|salah|maksud\w*|koreksi|betulkan|wrong|should|actually|instead)\b/i;

/** Membetulkan rancangan sebelumnya ("bukan, 90rb"), bukan catatan baru. */
export const isCorrection = (text: string) => CORRECTION.test(text);

/** "4 hari", "jam 10.30": angkanya waktu, bukan uang. */
const DURATION =
  /\b\d+\s*(?:menit|jam|hari|minggu|bulan|tahun|minutes?|hours?|days?|weeks?|months?|years?)\b|\b(?:jam|pukul)\s*\d{1,2}(?:[.:]\d{2})?/gi;

/** Ada jumlahnya, dalam angka atau kata. Tanpa itu tidak ada yang bisa dicatat. */
export const hasAmount = (text: string) =>
  /\d/.test(text.replace(DURATION, ' ')) || NUMBER_WORDS.test(text);

const FACTORS: Readonly<Record<string, number>> = {
  ribu: 1000,
  rb: 1000,
  k: 1000,
  juta: 1_000_000,
  jt: 1_000_000,
};

/** Satu-satunya jumlah di kalimat itu, dan kalimatnya tanpa jumlah. */
function takeAmount(text: string): { amount: number; rest: string } | null {
  const found: { amount: number; at: number; length: number }[] = [];
  for (const match of text.matchAll(AMOUNT)) {
    const [whole, prefix, digits = '', unit] = match;
    const grouped = /^\d{1,3}(?:[.,]\d{3})+$/.test(digits);
    // "1.500 ribu" bisa berarti dua hal.
    if (grouped && unit) return null;
    const value = grouped ? Number(digits.replace(/[.,]/g, '')) : Number(digits.replace(',', '.'));
    const amount = Math.round(value * (FACTORS[unit?.toLowerCase() ?? ''] ?? 1));
    // Angka kecil tanpa satuan adalah bagian keperluannya: "2 kopi".
    if (!prefix && !unit && amount < 1000) continue;
    found.push({ amount, at: match.index, length: whole.length });
  }
  const only = found[0];
  if (!only || found.length > 1 || only.amount < 1 || only.amount > MAX_DRAFT_AMOUNT) return null;
  return {
    amount: only.amount,
    rest: `${text.slice(0, only.at)} ${text.slice(only.at + only.length)}`,
  };
}

/** Hari yang disebut, dan kalimatnya tanpa keterangan hari. `null` = harinya tidak masuk akal. */
function takeDay(text: string, today: LocalDay): { day: LocalDay; rest: string } | null {
  const rules: [RegExp, (match: RegExpExecArray) => LocalDay | null][] = [
    [/\bkemarin\s+lusa\b/i, () => addDays(today, -2)],
    [
      /\b(\d{1,3})\s+(?:hari\s+(?:yang\s+)?lalu|days?\s+ago)\b/i,
      (m) => addDays(today, -Number(m[1])),
    ],
    [/\b(?:tadi\s+malam|semalam|last\s+night|kemarin|yesterday)\b/i, () => addDays(today, -1)],
    [/\b(?:tanggal|tgl)\s*(\d{1,2})\b/i, (m) => lastDayOfMonthNumber(Number(m[1]), today)],
    [
      /\b(?:hari\s+ini|barusan|today|this\s+morning|tadi(?:\s+(?:pagi|siang|sore))?)\b/i,
      () => today,
    ],
  ];
  for (const [pattern, dayOf] of rules) {
    const match = pattern.exec(text);
    if (!match) continue;
    const day = dayOf(match);
    if (day === null || !isDraftDay(day, today)) return null;
    return { day, rest: text.replace(pattern, ' ') };
  }
  return { day: today, rest: text };
}

function tidyNote(text: string, income: boolean): string {
  const words = text
    .replace(
      /\b(?:uang|duit)\s+(?:masuk|keluar)\b|\b(?:tolong|catat|sebesar|seharga|senilai)\b/gi,
      ' ',
    )
    .replace(income ? /\b(?:masuk|dapat|dapet|terima)\b/gi : /$^/, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '')
    .replace(/\s+(?:di|ke|buat|untuk|dari|for|at|on)$/i, '');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const normal = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');

/** Pos yang paling cocok dengan keperluan itu; dua yang sama cocok berarti pengguna yang memilih. */
export function guessPocket(note: string, context: SentenceContext): string | null {
  const exists = (id: string) => context.pockets.some((p) => p.id === id);
  const before = context.known?.find((k) => normal(k.note) === normal(note) && exists(k.pocketId));
  if (before) return before.pocketId;
  const words = new Set(normal(note).split(/[^\p{L}\d]+/u));
  const named = context.pockets.filter((p) =>
    normal(p.name)
      .split(/[^\p{L}\d]+/u)
      .some((word) => word.length > 2 && words.has(word)),
  );
  if (named.length > 0) return named.length === 1 ? (named[0]?.id ?? null) : null;
  const topics = TOPICS.filter((t) => t.words.test(note));
  const fits = context.pockets.filter((p) => topics.some((t) => t.pocket.test(p.name)));
  return fits.length === 1 ? (fits[0]?.id ?? null) : null;
}

export function readSentence(text: string, context: SentenceContext): MoneyDraft | null {
  const input = text.trim().replace(/\s+/g, ' ');
  if (input.length > MAX_LENGTH) return null;
  // Harinya diambil dulu: "kemarin lusa" dan "3 hari lalu" punya kata dan angka yang membingungkan.
  const dated = takeDay(input, context.today);
  if (!dated || UNSURE.test(dated.rest) || isCorrection(input)) return null;
  const money = takeAmount(dated.rest);
  if (!money) return null;
  const income = IN.test(money.rest);
  if (income && OUT.test(money.rest)) return null;
  const note = tidyNote(money.rest, income);
  return {
    kind: income ? 'in' : 'out',
    amount: money.amount,
    note,
    pocketId: income ? null : guessPocket(note, context),
    day: dated.day,
    salary: income && SALARY.test(money.rest),
  };
}
