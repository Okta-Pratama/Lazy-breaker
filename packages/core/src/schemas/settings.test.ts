import { describe, expect, it } from 'vitest';
import {
  defaultUserSettings,
  scheduleSettingsSchema,
  uiSettingsSchema,
  userSettingsSchema,
} from './settings';

describe('user_settings default (02-database §5)', () => {
  const s = defaultUserSettings();

  it('jadwal & sholat memakai parameter Kemenag', () => {
    expect(s.schedule.prayer).toEqual({
      enabled: true,
      method: 'kemenag',
      ihtiyatMinutes: 2,
      adjustments: { subuh: 0, dzuhur: 0, ashar: 0, maghrib: 0, isya: 0 },
      durationMinutes: 15,
      enabledPrayers: ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'],
      reminderOffsets: [10, 0],
      guardMode: 'focus',
      adhanSound: 'builtin:adzan_1',
    });
    expect(s.schedule.sleep).toEqual({
      targetMinutes: 480,
      minHealthyMinutes: 420,
      windDownMinutes: 30,
    });
    expect(s.schedule.defaultReminderOffsets).toEqual([10]);
    expect(s.schedule.conflictLookaheadDays).toBe(90);
    expect(s.schedule.notificationHorizonDays).toBe(14);
  });

  it('guard sesuai nilai blueprint', () => {
    expect(s.guard.baseDailyMinutes).toBe(60);
    expect(s.guard.maxDailyMinutes).toBe(180);
    expect(s.guard.earn).toEqual({
      blockMinutes: 30,
      rewardMinutes: 10,
      maxPerDay: 60,
      manualCountCapMinutes: 120,
    });
    expect(s.guard.lazyLock.checkTime).toBe('20:00');
    expect(s.guard.emergency).toEqual({
      enabled: true,
      grantMinutes: 5,
      maxPerDay: 2,
      waitSeconds: 30,
    });
    expect(s.guard.warnBeforeMinutes).toEqual([5, 1]);
    expect(s.guard.rollover).toEqual({ enabled: false, maxMinutes: 30 });
    expect(s.guard.alwaysAllowed).toEqual(['com.android.dialer', 'com.google.android.apps.maps']);
    expect(s.guard.allowedNames).toEqual({});
  });

  it('produktif, wake up, coach sesuai blueprint', () => {
    expect(s.productivity.dailyTargetMinutes).toBe(180);
    expect(s.productivity.pomodoro).toEqual({ focus: 25, shortBreak: 5, longBreak: 15, every: 4 });
    expect(s.productivity.workspaceCountsAs).toBeNull();
    expect(s.wakeup.defaultChallenges).toEqual(['face', 'math']);
    expect(s.wakeup.headphoneVolumeCapPercent).toBe(40);
    expect(s.coach).toEqual({
      enabled: false,
      shareAppNames: false,
      includeFinance: false,
      weeklyDay: 7,
      weeklyTime: '19:00',
    });
  });

  it('wake up: tantangan lama (pose/dance/object, About #132) dibuang tanpa merusak pengaturan', () => {
    const parsed = userSettingsSchema.parse({
      wakeup: { defaultChallenges: ['face', 'object', 'dance'], objectTargets: ['cup'] },
    });
    expect(parsed.wakeup.defaultChallenges).toEqual(['face']);
    expect(parsed.wakeup).not.toHaveProperty('objectTargets');
  });

  it('ui punya label highlight Insbook dan urutan kartu Hari Ini', () => {
    expect(s.ui.highlightLabels).toEqual({});
    expect(s.ui.todayCards).toEqual([]);
  });

  it('mengisi field yang hilang dari JSON parsial (baris baru berisi {})', () => {
    const parsed = userSettingsSchema.parse({ schedule: { sleep: { targetMinutes: 450 } } });
    expect(parsed.schedule.sleep.targetMinutes).toBe(450);
    expect(parsed.schedule.sleep.minHealthyMinutes).toBe(420);
    expect(parsed.guard.baseDailyMinutes).toBe(60);
  });

  it('menolak nilai di luar rentang', () => {
    expect(() => scheduleSettingsSchema.parse({ sleep: { targetMinutes: -5 } })).toThrow();
    expect(() => userSettingsSchema.parse({ coach: { weeklyTime: '25:99' } })).toThrow();
    expect(() => userSettingsSchema.parse({ schedule: { prayer: { method: 'mwl' } } })).toThrow();
  });
});

describe('ui.reader: pengaturan baca EPUB (07 §3.2)', () => {
  const defaults = {
    fontSize: 100,
    fontFamily: 'publisher',
    lineHeight: 1.5,
    margin: 'normal',
    theme: 'auto',
    flow: 'paginated',
  };

  it('default: ukuran 100%, font penerbit, spasi 1,5, margin normal, tema ikut aplikasi, mode halaman', () => {
    expect(defaultUserSettings().ui.reader).toEqual(defaults);
  });

  it('nilai rusak di satu field kembali ke default tanpa membuang pengaturan ui lain', () => {
    const ui = uiSettingsSchema.parse({
      highlightLabels: { '#fde047': 'Penting' },
      reader: { fontSize: 999, theme: 'neon', flow: 'scrolled', lineHeight: 1.8 },
    });
    expect(ui.highlightLabels).toEqual({ '#fde047': 'Penting' });
    expect(ui.reader).toEqual({ ...defaults, flow: 'scrolled', lineHeight: 1.8 });
  });

  it('reader yang bukan objek diganti default', () => {
    expect(uiSettingsSchema.parse({ reader: 'besar' }).reader).toEqual(defaults);
  });

  it('keuangan: default 12 §8, nilai rusak kembali ke default', () => {
    const s = userSettingsSchema.parse({});
    expect(s.finance).toEqual({
      enabled: false,
      currency: 'IDR',
      payday: 25,
      incomeType: 'fixed',
      coverDays: 30,
      bufferPocketId: null,
      salaryAmount: null,
      eveningReminder: { enabled: false, time: '21:00' },
      paydayReminder: true,
      billReminders: true,
      dailyRoundTo: 500,
    });
    const broken = userSettingsSchema.parse({
      finance: {
        payday: 40,
        dailyRoundTo: 7,
        salaryAmount: -5,
        eveningReminder: 'x',
        enabled: true,
      },
    });
    expect(broken.finance).toMatchObject({
      enabled: true,
      payday: 25,
      dailyRoundTo: 500,
      salaryAmount: null,
      eveningReminder: { enabled: false, time: '21:00' },
    });
  });
});
