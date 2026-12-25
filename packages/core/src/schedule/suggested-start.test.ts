import { describe, expect, it } from 'vitest';
import { suggestedStart } from './suggested-start';

const WIB = 'Asia/Jakarta';
const at = (clock: string) => new Date(`2026-12-28T${clock}:00+07:00`);

describe('jam mulai yang ditawarkan untuk jadwal baru', () => {
  it('hari ini: setengah jam berikutnya yang belum lewat', () => {
    expect(suggestedStart(at('19:20'), WIB)).toEqual({ day: '2026-12-28', time: '19:30' });
    expect(suggestedStart(at('19:30'), WIB)).toEqual({ day: '2026-12-28', time: '20:00' });
    expect(suggestedStart(at('05:01'), WIB)).toEqual({ day: '2026-12-28', time: '05:30' });
  });

  it('sudah larut: besok pagi, bukan tengah malam', () => {
    expect(suggestedStart(at('22:40'), WIB)).toEqual({ day: '2026-12-29', time: '08:00' });
    expect(suggestedStart(at('22:20'), WIB)).toEqual({ day: '2026-12-28', time: '22:30' });
  });

  it('sedang melihat hari lain: hari itu, jam 8 pagi', () => {
    expect(suggestedStart(at('19:20'), WIB, '2026-12-30')).toEqual({
      day: '2026-12-30',
      time: '08:00',
    });
    expect(suggestedStart(at('19:20'), WIB, '2026-12-28')).toEqual({
      day: '2026-12-28',
      time: '19:30',
    });
  });

  it('memakai tanggal di zona pengguna', () => {
    // 23.10 WIB sudah 01.10 keesokan harinya di Jayapura.
    expect(suggestedStart(at('23:10'), 'Asia/Jayapura')).toEqual({
      day: '2026-12-29',
      time: '01:30',
    });
  });
});
