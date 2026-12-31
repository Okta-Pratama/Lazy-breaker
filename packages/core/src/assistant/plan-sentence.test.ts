import { describe, expect, it } from 'vitest';
import { planProblem, tidyPlan, type PlanDraft } from './plan';
import { readPlan } from './plan-sentence';

// Jumat, 1 Januari 2027, 10.00.
const now = { today: '2027-01-01', minutes: 600 };
const read = (text: string) => readPlan(text, now);
const base: PlanDraft = { kind: 'task', title: '', day: null, weekly: [], time: null, end: null };

describe('readPlan: kalimat yang jelas', () => {
  const clear: [string, Partial<PlanDraft>][] = [
    ['alarm besok jam 5', { kind: 'alarm', day: '2027-01-02', time: '05:00' }],
    ['alarm jam 5', { kind: 'alarm', day: '2027-01-02', time: '05:00' }],
    ['Alarm jam 11', { kind: 'alarm', day: '2027-01-01', time: '11:00' }],
    ['bangunkan jam 5 besok', { kind: 'alarm', day: '2027-01-02', time: '05:00' }],
    ['tolong bangunkan aku jam 4.30 besok', { kind: 'alarm', day: '2027-01-02', time: '04:30' }],
    ['pasang alarm jam 5 pagi hari Senin', { kind: 'alarm', day: '2027-01-04', time: '05:00' }],
    ['alarm nanti jam 5', { kind: 'alarm', day: '2027-01-01', time: '17:00' }],
    ['alarm nanti malam jam 9', { kind: 'alarm', day: '2027-01-01', time: '21:00' }],
    ['alarm jam 3 sore', { kind: 'alarm', day: '2027-01-01', time: '15:00' }],
    ['alarm lusa pukul 06:15', { kind: 'alarm', day: '2027-01-03', time: '06:15' }],
    [
      'alarm tiap Senin sampai Jumat jam 5',
      { kind: 'alarm', day: '2027-01-04', weekly: [1, 2, 3, 4, 5], time: '05:00' },
    ],
    [
      'bangunin setiap hari jam 4.45',
      { kind: 'alarm', day: '2027-01-02', weekly: [1, 2, 3, 4, 5, 6, 7], time: '04:45' },
    ],
    [
      'alarm setiap Sabtu dan Minggu jam 7',
      { kind: 'alarm', day: '2027-01-02', weekly: [6, 7], time: '07:00' },
    ],
    [
      'kuliah tiap Selasa jam 8 sampai 10',
      {
        kind: 'event',
        title: 'Kuliah',
        day: '2027-01-05',
        weekly: [2],
        time: '08:00',
        end: '10:00',
      },
    ],
    [
      'kuliah basis data setiap Senin dan Rabu jam 10 sampai 12',
      {
        kind: 'event',
        title: 'Kuliah basis data',
        day: '2027-01-04',
        weekly: [1, 3],
        time: '10:00',
        end: '12:00',
      },
    ],
    ['rapat besok jam 9', { kind: 'event', title: 'Rapat', day: '2027-01-02', time: '09:00' }],
    [
      'rapat besok jam 10 sampai 2',
      { kind: 'event', title: 'Rapat', day: '2027-01-02', time: '10:00', end: '14:00' },
    ],
    [
      'futsal besok malam jam 8 sampai 10',
      { kind: 'event', title: 'Futsal', day: '2027-01-02', time: '20:00', end: '22:00' },
    ],
    [
      'jadwal dokter gigi tanggal 12 jam 13.30',
      { kind: 'event', title: 'Dokter gigi', day: '2027-01-12', time: '13:30' },
    ],
    [
      'seminar 3 Februari jam 9 pagi',
      { kind: 'event', title: 'Seminar', day: '2027-02-03', time: '09:00' },
    ],
    [
      'ngaji tiap hari Minggu jam 7',
      { kind: 'event', title: 'Ngaji', day: '2027-01-03', weekly: [7], time: '07:00' },
    ],
    ['tugas beli tinta besok', { title: 'Beli tinta', day: '2027-01-02' }],
    ['kumpulkan laporan hari Senin', { title: 'Kumpulkan laporan', day: '2027-01-04' }],
    ['tugas kimia deadline Rabu', { title: 'Tugas kimia', day: '2027-01-06' }],
    ['tambah tugas proposal magang', { title: 'Proposal magang', day: null }],
    ['ingatkan aku bayar kos tanggal 5', { title: 'Bayar kos', day: '2027-01-05' }],
    ['baca bab 3 3 hari lagi', { title: 'Baca bab 3', day: '2027-01-04' }],
    ['bayar listrik besok', { title: 'Bayar listrik', day: '2027-01-02' }],
    ['revisi skripsi tanggal 1 maret', { title: 'Revisi skripsi', day: '2027-03-01' }],
  ];
  it.each(clear)('%s', (text, draft) => {
    expect(read(text)).toEqual({ kind: 'plan', draft: { ...base, ...draft } });
  });
});

describe('readPlan: yang bisa berarti dua hal ditanyakan', () => {
  it.each([
    ['belajar basis data jam 3', 3, 'belajar basis data jam 15.00', '15:00'],
    ['kerja kelompok besok jam 1 sampai 3', 1, 'kerja kelompok besok jam 13.00 sampai 3', '13:00'],
    ['alarm jam 2', 2, 'alarm jam 14.00', '14:00'],
    ['kuliah tiap Kamis jam 6.30', 6, 'kuliah tiap Kamis jam 18.30', '18:30'],
  ])('%s', (text, hour, second, clock) => {
    const asked = read(text);
    expect(asked).toMatchObject({ kind: 'ask', hour, options: [{}, { clock, text: second }] });
    // Jawabannya langsung terbaca, tanpa bertanya lagi.
    if (asked?.kind !== 'ask') throw new Error('harus bertanya');
    for (const option of asked.options) {
      expect(read(option.text)).toMatchObject({ kind: 'plan', draft: { time: option.clock } });
    }
  });
});

describe('readPlan: menghapus dan mengubah ditolak di perangkat', () => {
  it.each([
    ['hapus semua tugas minggu ini', 'delete', 'tasks'],
    ['tolong hapus alarm besok', 'delete', 'alarms'],
    ['hapus jadwal kuliah', 'delete', 'schedule'],
    ['hapus pengeluaran tadi', 'delete', 'finance'],
    ['hapus semuanya', 'delete', null],
    ['matikan alarm besok', 'change', 'alarms'],
    ['tunda alarm 10 menit', 'change', 'alarms'],
    ['pindahkan jadwal rapat ke Selasa', 'change', 'schedule'],
    ['batalkan kuliah besok', 'change', 'schedule'],
  ])('%s', (text, what, page) => {
    expect(read(text)).toEqual({ kind: 'refuse', what, page });
  });
});

describe('readPlan: yang tidak pasti diserahkan ke AI', () => {
  it.each([
    'tugas IOT membuat sensor kelembapan tanah dengan deadline 1 minggu, beli alatnya 4 hari sebelum deadline',
    'kuliah basis data tiap selasa jam 8 sampai 10, bangunkan jam 6',
    'rapat Senin depan jam 9',
    'rapat minggu depan jam 9',
    'rapat minggu jam 9',
    'rapat Jumat jam 9',
    'ngaji tiap minggu jam 7',
    'alarm jam setengah 6',
    'alarm jam 12 malam',
    'alarm jam 5 lewat 10',
    'alarm jam 25',
    'alarm jam 5 untuk sahur',
    'alarm besok',
    'jangan pasang alarm besok jam 5',
    'kumpulkan laporan Senin jam 10',
    'bayar listrik 200rb besok',
    'tugas beli tinta dan kertas besok',
    'tugas besok apa',
    'besok ada jadwal apa?',
    'kuliah tiap Selasa',
    'belajar besok',
    'jaga malam jam 10 malam sampai 2',
    'tugas bulan depan',
    'tugas tanggal 31 februari',
    'makan siang 25rb',
    'catatan rapat besok jam 9',
    'halo',
    '',
  ])('%s', (text) => {
    expect(read(text)).toBeNull();
  });
});

describe('planProblem', () => {
  const event: PlanDraft = {
    ...base,
    kind: 'event',
    title: 'Rapat',
    day: '2027-01-02',
    time: '09:00',
  };
  it('menahan yang belum lengkap atau sudah lewat', () => {
    expect(planProblem(event, now)).toBeNull();
    expect(planProblem({ ...event, title: ' ' }, now)).toBe('title');
    expect(planProblem({ ...event, time: null }, now)).toBe('time');
    expect(planProblem({ ...event, day: null }, now)).toBe('day');
    expect(planProblem({ ...event, day: '2026-12-31' }, now)).toBe('past');
    expect(planProblem({ ...event, day: '2027-01-01' }, now)).toBe('past');
    expect(planProblem({ ...event, day: '2031-01-01' }, now)).toBe('far');
    expect(planProblem({ ...event, day: '2027-01-01', weekly: [5] }, now)).toBeNull();
    expect(planProblem({ ...base, title: 'Baca' }, now)).toBeNull();
    expect(planProblem({ ...event, kind: 'alarm', title: '' }, now)).toBeNull();
  });

  it('membuang isian yang tidak dipunyai jenisnya', () => {
    const full: PlanDraft = { ...event, title: ' Rapat ', weekly: [6], end: '10:00' };
    expect(tidyPlan(full)).toEqual({ ...full, title: 'Rapat' });
    expect(tidyPlan({ ...full, kind: 'alarm' })).toMatchObject({ weekly: [6], end: null });
    expect(tidyPlan({ ...full, kind: 'task' })).toMatchObject({ weekly: [], end: null });
  });
});
