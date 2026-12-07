import { describe, expect, it } from 'vitest';
import {
  EDIT_IDLE_MS,
  editingSummary,
  emptyEditingClock,
  recordEdit,
  type EditingClock,
} from './editing-time';

const T0 = Date.UTC(2026, 11, 7, 7, 0, 0);
const at = (seconds: number) => T0 + seconds * 1000;

function edits(...seconds: number[]): EditingClock {
  return seconds.reduce((clock, s) => recordEdit(clock, at(s)), emptyEditingClock());
}

describe('waktu aktif menyunting', () => {
  it('perubahan pertama hanya menandai awal', () => {
    expect(edits(0)).toEqual({ activeMs: 0, startedAt: at(0), lastChangeAt: at(0) });
  });

  it('jeda ≤ 2 menit antar perubahan dihitung aktif', () => {
    expect(edits(0, 30, 150).activeMs).toBe(150_000);
  });

  it('jeda > 2 menit tidak dihitung (pengguna diam)', () => {
    expect(edits(0, 60, 60 + 121, 60 + 121 + 10).activeMs).toBe(70_000);
    expect(EDIT_IDLE_MS).toBe(120_000);
  });

  it('jam mundur (perangkat diubah) tidak mengurangi waktu', () => {
    const clock = recordEdit(edits(0, 60), at(30));
    expect(clock.activeMs).toBe(60_000);
    expect(clock.lastChangeAt).toBe(at(60));
  });

  it('ringkasan untuk sesi: mulai, selesai, detik aktif, layak dicatat bila ≥ 1 menit', () => {
    expect(editingSummary(edits(0, 30, 90))).toEqual({
      startedAt: at(0),
      endedAt: at(90),
      activeSeconds: 90,
      worthRecording: true,
    });
    expect(editingSummary(edits(0, 30))?.worthRecording).toBe(false);
    expect(editingSummary(emptyEditingClock())).toBeNull();
  });
});
