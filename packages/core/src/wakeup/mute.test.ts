import { describe, expect, it } from 'vitest';
import { wakeupSettingsSchema } from '../schemas';
import { activeMute, muteUntil } from './mute';

const now = new Date('2026-12-25T14:00:00.000Z'); // 21.00 WIB
const TZ = 'Asia/Jakarta';

describe('bungkam alarm', () => {
  it('bawaannya tidak dibungkam; data rusak dianggap tidak dibungkam', () => {
    expect(wakeupSettingsSchema.parse({}).alarmMute).toBeNull();
    expect(wakeupSettingsSchema.parse({ alarmMute: { until: 'x' } }).alarmMute).toBeNull();
  });

  it('besok jam 12.00 waktu lokal melewati alarm Subuh besok', () => {
    expect(muteUntil('tomorrow', now, TZ)).toBe('2026-12-26T05:00:00.000Z');
    // Lewat tengah malam (00.30 WIB): "besok" tetap tanggal berikutnya.
    expect(muteUntil('tomorrow', new Date('2026-12-25T17:30:00.000Z'), TZ)).toBe(
      '2026-12-27T05:00:00.000Z',
    );
  });

  it('8 jam, dan sampai dinyalakan lagi', () => {
    expect(muteUntil('hours', now, TZ)).toBe('2026-12-25T22:00:00.000Z');
    expect(muteUntil('manual', now, TZ)).toBeNull();
  });

  it('berakhir sendiri kecuali yang tanpa batas', () => {
    const mute = { until: '2026-12-25T14:00:01.000Z', mode: 'vibrate' as const };
    expect(activeMute(mute, now)).toEqual(mute);
    expect(activeMute(mute, new Date('2026-12-25T14:00:01.000Z'))).toBeNull();
    expect(activeMute({ until: null, mode: 'silent' }, now)).not.toBeNull();
    expect(activeMute(null, now)).toBeNull();
  });
});
