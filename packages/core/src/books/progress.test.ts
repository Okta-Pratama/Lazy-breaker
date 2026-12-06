import { describe, expect, it } from 'vitest';
import {
  advanceBookmark,
  finishState,
  fractionProgress,
  pdfProgress,
  resolveResume,
} from './progress';

describe('pdfProgress', () => {
  it('menghitung persen halaman yang sedang dibaca, 2 desimal', () => {
    expect(pdfProgress(1, 3)).toBe(33.33);
    expect(pdfProgress(2, 3)).toBe(66.67);
    expect(pdfProgress(50, 200)).toBe(25);
  });

  it('halaman terakhir = 100', () => {
    expect(pdfProgress(200, 200)).toBe(100);
    expect(pdfProgress(1, 1)).toBe(100);
  });

  it('membatasi ke 0–100 jika halaman di luar rentang', () => {
    expect(pdfProgress(250, 200)).toBe(100);
    expect(pdfProgress(0, 200)).toBe(0);
  });

  it('total halaman tidak valid → 0', () => {
    expect(pdfProgress(3, 0)).toBe(0);
  });
});

describe('finishState', () => {
  it('halaman terakhir → selesai otomatis', () => {
    expect(finishState(100, true)).toBe('auto');
  });

  it('≥ 98% → tawarkan tombol "Tandai selesai"', () => {
    expect(finishState(98, false)).toBe('offer');
    expect(finishState(99.5, false)).toBe('offer');
  });

  it('di bawah 98% → belum', () => {
    expect(finishState(97.99, false)).toBe('none');
  });
});

describe('advanceBookmark (perilaku Insbook)', () => {
  it('maju ke halaman yang lebih jauh', () => {
    expect(advanceBookmark(10, 12)).toBe(12);
  });

  it('tidak mundur saat membaca ulang halaman sebelumnya', () => {
    expect(advanceBookmark(10, 4)).toBe(10);
    expect(advanceBookmark(10, 10)).toBe(10);
  });

  it('tanpa bookmark tidak membuat bookmark baru', () => {
    expect(advanceBookmark(null, 12)).toBeNull();
  });
});

describe('resolveResume', () => {
  const thisDevice = 'dev-hp';

  it('belum pernah dibaca → mulai dari awal tanpa tawaran', () => {
    expect(resolveResume({ synced: null, own: null, thisDeviceId: thisDevice })).toEqual({
      start: null,
      offer: null,
    });
  });

  it('perangkat ini belum pernah membuka → langsung ke posisi tersinkron', () => {
    const synced = { location: 'page:120', percent: 40, deviceId: 'dev-win' };
    expect(resolveResume({ synced, own: null, thisDeviceId: thisDevice })).toEqual({
      start: 'page:120',
      offer: null,
    });
  });

  it('perangkat lain membaca lebih jauh → buka posisi sendiri, tawarkan posisi perangkat lain', () => {
    const synced = { location: 'page:120', percent: 40, deviceId: 'dev-win' };
    const own = { location: 'page:30', percent: 10 };
    expect(resolveResume({ synced, own, thisDeviceId: thisDevice })).toEqual({
      start: 'page:30',
      offer: { location: 'page:120', percent: 40, deviceId: 'dev-win' },
    });
  });

  it('posisi tersinkron dari perangkat ini sendiri → tanpa tawaran', () => {
    const synced = { location: 'page:120', percent: 40, deviceId: thisDevice };
    const own = { location: 'page:30', percent: 10 };
    expect(resolveResume({ synced, own, thisDeviceId: thisDevice })).toEqual({
      start: 'page:120',
      offer: null,
    });
  });

  it('perangkat lain tertinggal → tetap di posisi sendiri tanpa tawaran', () => {
    const synced = { location: 'page:20', percent: 5, deviceId: 'dev-win' };
    const own = { location: 'page:30', percent: 10 };
    expect(resolveResume({ synced, own, thisDeviceId: thisDevice })).toEqual({
      start: 'page:30',
      offer: null,
    });
  });

  it('perangkat tidak diketahui (data lama tanpa device_id) dianggap perangkat lain', () => {
    const synced = { location: 'page:90', percent: 30, deviceId: null };
    const own = { location: 'page:30', percent: 10 };
    expect(resolveResume({ synced, own, thisDeviceId: thisDevice }).offer).toEqual(synced);
  });

  it('posisi tersinkron tanpa lokasi diabaikan', () => {
    const synced = { location: null, percent: 0, deviceId: 'dev-win' };
    const own = { location: 'page:30', percent: 10 };
    expect(resolveResume({ synced, own, thisDeviceId: thisDevice })).toEqual({
      start: 'page:30',
      offer: null,
    });
  });
});

describe('fractionProgress (EPUB)', () => {
  it('pecahan 0–1 dari reader menjadi persen 2 desimal', () => {
    expect(fractionProgress(0.3333333)).toBe(33.33);
    expect(fractionProgress(0)).toBe(0);
    expect(fractionProgress(1)).toBe(100);
  });

  it('nilai di luar rentang atau bukan angka dijepit', () => {
    expect(fractionProgress(1.0000001)).toBe(100);
    expect(fractionProgress(-0.2)).toBe(0);
    expect(fractionProgress(Number.NaN)).toBe(0);
  });
});
