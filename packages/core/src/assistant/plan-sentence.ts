/**
 * Pembaca kalimat tugas, jadwal, dan alarm yang singkat dan jelas ("alarm besok jam 5"), supaya
 * tidak memakai AI maupun jatahnya. Setiap kata harus dimengerti: sisa yang membingungkan membuat
 * hasilnya `null`, dan AI yang membacanya.
 */
import { addDays, parseClock, type LocalDay } from '../time';
import { isRealDay } from './draft';
import { firstWeekly, isoWeekday, type LocalNow, type PlanDraft } from './plan';

export type RefusedPage = 'tasks' | 'schedule' | 'alarms' | 'finance';

export type PlanReading =
  | { kind: 'plan'; draft: PlanDraft }
  /** Jamnya bisa pagi atau sore; `text` = kalimat yang sama dengan jam yang sudah pasti. */
  | { kind: 'ask'; hour: number; options: { clock: string; text: string }[] }
  /** Menghapus dan mengubah memang tidak pernah dikerjakan Asisten. */
  | { kind: 'refuse'; what: 'delete' | 'change'; page: RefusedPage | null };

const MAX_LENGTH = 120;

const DAYS: Readonly<Record<string, number>> = {
  senin: 1,
  selasa: 2,
  rabu: 3,
  kamis: 4,
  jumat: 5,
  "jum'at": 5,
  sabtu: 6,
  minggu: 7,
  ahad: 7,
};
const DAY = "(?:senin|selasa|rabu|kamis|jum'?at|sabtu|minggu|ahad)";
const MONTHS = [
  'januari',
  'februari',
  'maret',
  'april',
  'mei',
  'juni',
  'juli',
  'agustus',
  'september',
  'oktober',
  'november',
  'desember',
];
const MONTH = `(?:${MONTHS.join('|')})`;
const PART = '(?:pagi|siang|sore|malam)';

const PLEASE = '(?:tolong|coba|mohon)\\s+';
const DELETE = new RegExp(`^(?:${PLEASE})?(?:hapus\\w*|buang|delete|hilangkan)\\b`, 'i');
const CHANGE = new RegExp(
  `^(?:${PLEASE})?(?:batal\\w*|matikan|matiin|nonaktifkan|tunda|undur\\w*|geser|pindah\\w*|ubah|ganti|edit|tandai)\\b`,
  'i',
);
const PAGES: readonly [RegExp, RefusedPage][] = [
  [/\balarm\b/i, 'alarms'],
  [/\b(?:tugas|papan|kartu|kolom)\b/i, 'tasks'],
  [/\b(?:jadwal|kuliah|rapat|acara)\b/i, 'schedule'],
  [/\b(?:uang|keuangan|pengeluaran|pemasukan|pos|gaji)\b/i, 'finance'],
];

/** Lebih dari satu hal, pertanyaan, atau larangan: bukan untuk dibaca di sini. */
const TANGLED =
  /[?;,\n]|\b(?:dan|lalu|terus|kemudian|juga|serta|sekalian|atau|kalau|jika|jangan|tidak|nggak|gak|ga|apa|apakah|berapa|kapan|mana|siapa|ada|undang|ajak|catatan)\b/i;
/** Keterangan waktu yang tersisa berarti ada yang belum terbaca. */
const LEFTOVER = new RegExp(
  `\\b(?:${DAY}|hari|besok|lusa|nanti|kemarin|tadi|jam|pukul|pkl|menit|detik|minggu|pekan|bulan|tahun|tanggal|tgl|setengah|sebelum|sesudah|setelah|selama|mulai|sampai|sampe|hingga|kecuali|lagi|depan|tiap|setiap|deadline|tenggat|${PART}|subuh|rp|rb|ribu|jt|juta|${MONTH})\\b|\\d\\s*(?:k|rb|jt)\\b|\\d{4,}|\\d[./:]\\d`,
  'i',
);

const ALARM =
  /^(?:(?:pasang|buat|setel|set|nyalakan|tambah)(?:kan|in)?\s+)?alarm\b|^(?:bangunkan|bangunin)(?:\s+(?:aku|saya|gue|gw))?\b/i;
const REMIND = /^(?:ingatkan|ingetin)(?:\s+(?:aku|saya|gue|gw))?(?:\s+(?:untuk|buat))?\s+/i;
const TASK = /^((?:tambah|buat|catat|bikin)(?:kan|in)?\s+)?tugas(?:\s+baru)?\s+/i;
const EVENT = /^(?:(?:tambah|buat|catat|bikin)(?:kan|in)?\s+)?jadwal(?:\s+baru)?\s+/i;
const VERB =
  /^(?:beli|buat|bikin|kumpul(?:kan|in)?|kerjakan|kerjain|selesaikan|siapkan|siapin|kirim|cetak|print|baca|bayar|cuci|ambil|kembalikan|balikin|hubungi|telepon|revisi|tulis|isi|daftar|unggah|upload|submit)\s/i;

const PLEASE_START = new RegExp(`^${PLEASE}`, 'i');
const cut = (text: string, match: RegExpExecArray) =>
  `${text.slice(0, match.index)} ${text.slice(match.index + match[0].length)}`;

interface When {
  day: LocalDay | null;
  weekly: number[];
  part: string | null;
  rest: string;
}

/** Nomor hari dari "Senin", "Senin dan Rabu", atau "Senin sampai Jumat". */
function weekdaysOf(text: string): number[] | null {
  const names = [...text.toLowerCase().matchAll(new RegExp(DAY, 'g'))].map((m) => DAYS[m[0]] ?? 0);
  const [from = 0, to = 0] = names;
  if (/sampai|sampe|hingga|-/i.test(text)) {
    if (names.length !== 2 || to <= from) return null;
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  }
  return [...new Set(names)].sort((a, b) => a - b);
}

function monthDay(date: number, month: string | undefined, today: LocalDay): LocalDay | null {
  const [year = 0, thisMonth = 0] = today.split('-').map(Number);
  const at = (y: number, m: number) =>
    `${String(y)}-${String(m).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
  const wanted = month ? MONTHS.indexOf(month.toLowerCase()) + 1 : thisMonth;
  const first = at(year, wanted);
  if (first >= today) return isRealDay(first) ? first : null;
  const next = month
    ? at(year + 1, wanted)
    : thisMonth === 12
      ? at(year + 1, 1)
      : at(year, thisMonth + 1);
  return isRealDay(next) ? next : null;
}

/** Hari yang disebut. `null` = ada, tetapi bisa berarti dua hal. */
function takeDay(text: string, today: LocalDay): When | null {
  const separator =
    '(?:\\s*,\\s*(?:dan\\s+)?|\\s+dan\\s+|\\s*&\\s*|\\s+(?:sampai|sampe|hingga)\\s+|\\s*-\\s*)';
  const weekly = new RegExp(
    `\\b(?:se)?tiap\\s+(?:hari\\s+)?(${DAY}(?:${separator}(?:hari\\s+)?${DAY})*)\\b`,
    'i',
  ).exec(text);
  if (weekly) {
    const days = weekdaysOf(weekly[1] ?? '');
    // "tiap minggu" bisa berarti seminggu sekali.
    if (!days || (days.join() === '7' && !/hari\s+minggu|ahad/i.test(weekly[0]))) return null;
    return { day: null, weekly: days, part: null, rest: cut(text, weekly) };
  }
  const daily = /\b(?:se)?tiap\s+hari(\s+kerja)?\b/i.exec(text);
  if (daily) {
    const days = daily[1] ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6, 7];
    return { day: null, weekly: days, part: null, rest: cut(text, daily) };
  }
  const rules: [RegExp, (m: RegExpExecArray) => LocalDay | null][] = [
    [/\b(\d{1,3})\s+hari\s+lagi\b/i, (m) => addDays(today, Number(m[1]))],
    [
      new RegExp(`\\b(?:tanggal|tgl)\\s*(\\d{1,2})(?:\\s+(${MONTH}))?\\b(?!\\s*\\d)`, 'i'),
      (m) => monthDay(Number(m[1]), m[2], today),
    ],
    [
      new RegExp(`\\b(\\d{1,2})\\s+(${MONTH})\\b(?!\\s*\\d)`, 'i'),
      (m) => monthDay(Number(m[1]), m[2], today),
    ],
    [
      new RegExp(`\\b(hari\\s+)?(${DAY})\\b(\\s+(?:depan|ini|lalu|kemarin|dan|sampai|-))?`, 'i'),
      (m) => {
        const wanted = DAYS[(m[2] ?? '').toLowerCase()] ?? 0;
        // "Senin depan", "minggu", dan nama hari ini sendiri sama-sama punya dua arti.
        if (m[3] || (/^minggu$/i.test(m[2] ?? '') && !m[1])) return null;
        return wanted === isoWeekday(today) ? null : firstWeekly([wanted], today);
      },
    ],
    [/\bbesok\b(?!\s+lusa)/i, () => addDays(today, 1)],
    [/\b(?:besok\s+)?lusa\b/i, () => addDays(today, 2)],
    [/\b(?:hari\s+ini|nanti)\b/i, () => today],
  ];
  for (const [pattern, dayOf] of rules) {
    const match = pattern.exec(text);
    if (!match) continue;
    const day = dayOf(match);
    if (day === null) return null;
    // "besok malam jam 8": bagian harinya milik jamnya.
    const part = new RegExp(`^\\s+(${PART})\\b(?!\\s*\\d)`, 'i').exec(
      text.slice(match.index + match[0].length),
    );
    const whole = Object.assign([match[0] + (part?.[0] ?? '')], {
      index: match.index,
      input: text,
    }) as RegExpExecArray;
    return { day, weekly: [], part: part?.[1]?.toLowerCase() ?? null, rest: cut(text, whole) };
  }
  return { day: null, weekly: [], part: null, rest: text };
}

const HOUR = `(\\d{1,2})(?:[.:](\\d{2}))?(?:\\s*(${PART}|subuh))?`;
const CLOCK = new RegExp(
  `\\b(?:jam|pukul|pkl)\\s*${HOUR}(?:\\s*(?:sampai|sampe|hingga|s\\/d|-|–)\\s*(?:(?:jam|pukul)\\s*)?${HOUR})?(?![\\d.:])`,
  'i',
);

const format = (hour: number, minute: string) => `${String(hour).padStart(2, '0')}:${minute}`;

/** Jam 24 dari jam dan bagian harinya; `null` = pasangan yang tidak lazim ("jam 12 malam"). */
function withPart(hour: number, part: string): number | null {
  if (hour > 12) return part === 'pagi' || part === 'subuh' ? null : hour;
  switch (part) {
    case 'pagi':
    case 'subuh':
      return hour >= 1 && hour < 12 ? hour : null;
    case 'siang':
      return hour >= 10 ? hour : hour <= 4 && hour >= 1 ? hour + 12 : null;
    case 'sore':
      return hour >= 2 && hour <= 7 ? hour + 12 : null;
    default:
      return hour >= 6 && hour < 12 ? hour + 12 : null;
  }
}

interface Clock {
  time: string;
  end: string | null;
  /** Kedua kemungkinannya, bila jamnya tidak jelas pagi atau sore. */
  unsure: [number, number] | null;
  rest: string;
  match: RegExpExecArray;
}

function takeClock(text: string, dayPart: string | null, clearFrom: number): Clock | null {
  const match = CLOCK.exec(text);
  if (!match) return null;
  const [, rawHour = '', minute = '00', ownPart, rawEnd, endMinute = '00', endPart] = match;
  const hour = Number(rawHour);
  if (hour > 23 || Number(minute) > 59 || Number(endMinute) > 59) return null;
  const part = ownPart?.toLowerCase() ?? dayPart;
  let start: number;
  let unsure: Clock['unsure'] = null;
  if (part) {
    const found = withPart(hour, part);
    if (found === null) return null;
    start = found;
  } else {
    start = hour;
    // "03.00" dan "15.00" sudah pasti; "3" dan "3.30" belum.
    const exact = hour > 12 || rawHour.startsWith('0');
    if (!exact && hour < clearFrom) unsure = [hour, hour + 12];
  }
  let end: string | null = null;
  if (rawEnd !== undefined) {
    const last = Number(rawEnd);
    if (last > 23) return null;
    const from = start * 60 + Number(minute);
    const choices = endPart
      ? [withPart(last, endPart.toLowerCase())]
      : last <= 12 && !rawEnd.startsWith('0')
        ? [last, last + 12]
        : [last];
    const fit = choices.find((h) => h !== null && h < 24 && h * 60 + Number(endMinute) > from);
    if (fit === undefined || fit === null) return null;
    end = format(fit, endMinute);
  }
  return { time: format(start, minute), end, unsure, rest: cut(text, match), match };
}

const titled = (text: string) => {
  const title = text
    .replace(/\s+/g, ' ')
    .replace(/^[\s.:-]+|[\s.:-]+$/g, '')
    .replace(/^(?:untuk|buat)\s+(?=\S+\s)/i, '')
    .replace(/\s+(?:pada|di|untuk|dengan)$/i, '')
    .trim();
  return title.charAt(0).toUpperCase() + title.slice(1);
};
const usable = (title: string) =>
  /\p{L}{2}/u.test(title) && !TANGLED.test(title) && !LEFTOVER.test(title);

export function readPlan(text: string, now: LocalNow): PlanReading | null {
  const input = text.trim().replace(/[ \t]+/g, ' ');
  if (DELETE.test(input) || CHANGE.test(input)) {
    const page = PAGES.find(([words]) => words.test(input))?.[1] ?? null;
    return { kind: 'refuse', what: DELETE.test(input) ? 'delete' : 'change', page };
  }
  if (input.length > MAX_LENGTH) return null;
  const { today, minutes } = now;
  const said = input.replace(PLEASE_START, '').replace(/[.!]+$/, '');
  const alarm = ALARM.test(said);
  const remind = !alarm && REMIND.test(said);
  const task = !alarm && !remind && TASK.test(said);
  const when = takeDay(said, today);
  if (!when) return null;
  const { weekly } = when;

  // Alarm tanpa keterangan hampir selalu pagi, kecuali disebut "nanti" atau "hari ini".
  const clearFrom = alarm && when.day !== today ? 3 : 7;
  const clock = takeClock(when.rest, when.part, clearFrom);
  if (/\b(?:jam|pukul|pkl)\b/i.test(when.rest) && !clock) return null;

  if (!clock) {
    if (alarm || weekly.length > 0 || when.part) return null;
    const known = task || remind || (VERB.test(said) && when.day !== null);
    if (!known) return null;
    let body = when.rest
      .replace(/\b(?:dengan\s+)?(?:deadline|tenggat|paling\s+lambat|maksimal)(?:nya)?\s*$/i, ' ')
      .trim();
    if (remind) body = body.replace(REMIND, '');
    // "tugas kimia" tetap memakai kata tugasnya; "tugas beli tinta" tidak perlu.
    const inner = body.replace(TASK, '');
    if (task && (VERB.test(`${inner} `) || TASK.exec(body)?.[1])) body = inner;
    const title = titled(body);
    if (!usable(title)) return null;
    return {
      kind: 'plan',
      draft: { kind: 'task', title, day: when.day, weekly: [], time: null, end: null },
    };
  }

  // Tugas dengan jam bisa berarti tenggat atau waktu mengerjakannya.
  if (task || remind || (!alarm && VERB.test(said))) return null;
  const title = titled(clock.rest.replace(alarm ? ALARM : EVENT, ' '));
  if (alarm ? title !== '' || clock.end !== null : !usable(title) || /\d/.test(title)) return null;

  let { time } = clock;
  if (clock.unsure) {
    const [early, late] = clock.unsure;
    const minute = time.slice(3);
    const passed = when.day === today && early * 60 + Number(minute) <= minutes;
    if (!passed) {
      const at = said.indexOf(clock.match[0]);
      if (at < 0) return null;
      const options = [early, late].map((hour) => {
        const sure = format(hour, minute);
        const phrase = clock.match[0].replace(/\d{1,2}(?:[.:]\d{2})?/, sure.replace(':', '.'));
        const whole = said.slice(0, at) + phrase + said.slice(at + clock.match[0].length);
        return { clock: sure, text: whole };
      });
      return { kind: 'ask', hour: early, options };
    }
    // Paginya sudah lewat, jadi yang dimaksud pasti sorenya.
    time = format(late, minute);
  }
  const soon = parseClock(time) > minutes;
  const day =
    weekly.length > 0
      ? firstWeekly(weekly, soon ? today : addDays(today, 1))
      : (when.day ?? (soon ? today : addDays(today, 1)));
  if (clock.end !== null && parseClock(clock.end) <= parseClock(time)) return null;
  return {
    kind: 'plan',
    draft: { kind: alarm ? 'alarm' : 'event', title, day, weekly, time, end: clock.end },
  };
}
