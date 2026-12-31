import { describe, expect, it } from 'vitest';
import { hasAmount, readSentence, type SentenceContext } from './sentence';

const context: SentenceContext = {
  today: '2026-12-29',
  pockets: [
    { id: 'food', name: 'Makan' },
    { id: 'ride', name: 'Transport' },
    { id: 'bills', name: 'Tagihan' },
    { id: 'fun', name: 'Keinginan' },
  ],
  known: [{ note: 'Futsal', pocketId: 'fun' }],
};
const read = (text: string) => readSentence(text, context);

describe('readSentence', () => {
  it('membaca jumlah dalam berbagai cara menulis', () => {
    const amounts: [string, number][] = [
      ['makan 25rb', 25_000],
      ['makan 25 ribu', 25_000],
      ['makan 25k', 25_000],
      ['makan Rp25.000', 25_000],
      ['makan rp 25000', 25_000],
      ['kos 1,5 juta', 1_500_000],
      ['kos 1.5jt', 1_500_000],
      ['kos 1.500.000', 1_500_000],
      ['makan 12,5rb', 12_500],
    ];
    for (const [text, amount] of amounts) expect(read(text)?.amount, text).toBe(amount);
  });

  it('menyiapkan uang keluar beserta pos dan keperluannya', () => {
    expect(read('makan siang 25rb')).toEqual({
      kind: 'out',
      amount: 25_000,
      note: 'Makan siang',
      pocketId: 'food',
      day: '2026-12-29',
      salary: false,
    });
    expect(read('bayar kos 1,5 juta kemarin')).toMatchObject({
      note: 'Bayar kos',
      pocketId: 'bills',
      day: '2026-12-28',
    });
    expect(read('2 kopi 30rb')).toMatchObject({ note: '2 kopi', amount: 30_000, pocketId: 'food' });
    expect(read('bensin 50rb')?.pocketId).toBe('ride');
    expect(read('futsal 40rb')?.pocketId).toBe('fun');
    expect(read('kado 40rb')?.pocketId).toBeNull();
  });

  it('mengenali uang masuk dan gaji', () => {
    expect(read('gaji masuk 5 juta')).toMatchObject({ kind: 'in', note: 'Gaji', salary: true });
    expect(read('dapat bonus 300rb')).toMatchObject({ kind: 'in', salary: false, pocketId: null });
    expect(read('uang masuk 300rb dari Sari')).toMatchObject({ kind: 'in', note: 'Dari Sari' });
  });

  it('mengerti hari yang sudah lewat', () => {
    const days: [string, string][] = [
      ['makan 25rb hari ini', '2026-12-29'],
      ['tadi pagi sarapan 15rb', '2026-12-29'],
      ['tadi malam makan 15rb', '2026-12-28'],
      ['kemarin lusa makan 15rb', '2026-12-27'],
      ['makan 15rb 3 hari lalu', '2026-12-26'],
      ['makan 15rb tanggal 5', '2026-12-05'],
      ['makan 15rb tgl 30', '2026-11-30'],
      ['lunch 15k yesterday', '2026-12-28'],
    ];
    for (const [text, day] of days) expect(read(text)?.day, text).toBe(day);
    expect(read('tadi pagi sarapan 15rb')?.note).toBe('Sarapan');
  });

  it('menyerahkan yang meragukan ke AI', () => {
    for (const text of [
      'makan 25',
      'makan 25rb parkir 5rb',
      'gaji 5 juta 500 ribu',
      'bayar gaji mbak 500rb',
      'tiket masuk 50rb',
      'besok bayar kos 1 juta',
      'pinjam ke Budi 100rb',
      'makan 25rb senin',
      'makan 25rb 12/12/2026',
      'makan 25rb 12 des',
      'berapa sisa 25rb?',
      'hapus makan 25rb',
      'harusnya 90rb',
      'makan 0rb',
      'makan 15rb tanggal 32',
      `makan ${'enak '.repeat(30)} 25rb`,
    ]) {
      expect(read(text), text).toBeNull();
    }
  });
});

describe('hasAmount', () => {
  it('tanpa angka tidak perlu ditanyakan ke AI', () => {
    expect(hasAmount('halo')).toBe(false);
    expect(hasAmount('makan siang')).toBe(false);
    expect(hasAmount('makan 25')).toBe(true);
    expect(hasAmount('makan dua puluh lima ribu')).toBe(true);
    expect(hasAmount('bayar sejuta')).toBe(true);
  });

  it('lama waktu bukan jumlah uang', () => {
    expect(hasAmount('tugas IOT deadline 1 minggu, beli alat paling lambat 4 hari')).toBe(false);
    expect(hasAmount('rapat jam 10.30')).toBe(false);
    expect(hasAmount('kos 1 bulan 500')).toBe(true);
  });
});
