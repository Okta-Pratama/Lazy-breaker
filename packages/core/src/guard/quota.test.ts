import { describe, expect, it } from 'vitest';
import { deterministicId } from '../ids';
import { defaultUserSettings } from '../schemas';
import { computeBase, computeDailyLedger, type QuotaInput } from './quota';

const U = '11111111-1111-4111-8111-111111111111';
const DAY = '2026-12-14';
const settings = defaultUserSettings().guard;

function input(overrides: Partial<QuotaInput> = {}): QuotaInput {
  return {
    userId: U,
    day: DAY,
    settings,
    lastWeek: null,
    today: {
      weightedProductiveMinutes: 0,
      manualWeightedMinutes: 0,
      wakeOnTime: false,
      sleepClean: false,
      streakDays: 0,
    },
    yesterday: null,
    ...overrides,
  };
}

const byReason = (rows: ReturnType<typeof computeDailyLedger>) =>
  Object.fromEntries(rows.map((r) => [r.reason, r.delta_minutes]));

describe('computeBase (04 §2.1)', () => {
  it('minggu pertama tanpa data memakai ×1,00', () => {
    expect(computeBase(null, settings)).toMatchObject({ minutes: 60, multiplier: 1 });
  });

  it.each([
    [0.39, 0.5, 30],
    [0.4, 0.75, 45],
    [0.69, 0.75, 45],
    [0.7, 1, 60],
    [0.99, 1, 60],
    [1, 1.25, 75],
    [1.29, 1.25, 75],
    [1.3, 1.5, 90],
    [2.5, 1.5, 90],
  ])('rasio %f → pengali %f → %i menit', (ratio, multiplier, minutes) => {
    const result = computeBase({ weightedMinutes: ratio * 1000, targetMinutes: 1000 }, settings);
    expect(result).toMatchObject({ multiplier, minutes });
  });

  it('target nol minggu lalu dianggap minggu pertama (×1,00), bukan pembagian nol', () => {
    expect(computeBase({ weightedMinutes: 50, targetMinutes: 0 }, settings).multiplier).toBe(1);
  });

  it('di-clamp ke batas min/max pengaturan', () => {
    const tight = { ...settings, baseDailyMinutes: 200, maxDailyMinutes: 180, minDailyMinutes: 40 };
    expect(computeBase({ weightedMinutes: 2000, targetMinutes: 1000 }, tight).minutes).toBe(180);
    const low = { ...settings, baseDailyMinutes: 60, minDailyMinutes: 40 };
    expect(computeBase({ weightedMinutes: 0, targetMinutes: 1000 }, low).minutes).toBe(40);
  });
});

describe('computeDailyLedger (04 §2.2–2.3)', () => {
  it('selalu ada base + earned_productive dengan id deterministik = kunci alami repository', () => {
    const rows = computeDailyLedger(input());
    const base = rows.find((r) => r.reason === 'base');
    expect(base?.id).toBe(deterministicId(['quota_ledger', U, 'base', DAY]));
    expect(base?.delta_minutes).toBe(60);
    expect(base?.ledger_date).toBe(DAY);
    expect(base?.created_by).toBe('engine');
    expect(byReason(rows).earned_productive).toBe(0);
  });

  it('idempoten: dua kali hitung → id & delta sama persis', () => {
    const i = input({ today: { ...input().today, weightedProductiveMinutes: 95 } });
    expect(computeDailyLedger(i)).toEqual(computeDailyLedger(i));
  });

  it('earned: tiap 30 menit berbobot = +10, maks +60/hari', () => {
    const at = (m: number) =>
      byReason(
        computeDailyLedger(input({ today: { ...input().today, weightedProductiveMinutes: m } })),
      ).earned_productive;
    expect(at(29)).toBe(0);
    expect(at(30)).toBe(10);
    expect(at(95)).toBe(30);
    expect(at(180)).toBe(60);
    expect(at(600)).toBe(60);
  });

  it('earned: menit dari sesi manual dihitung maks 120/hari', () => {
    const rows = computeDailyLedger(
      input({
        today: { ...input().today, weightedProductiveMinutes: 200, manualWeightedMinutes: 200 },
      }),
    );
    expect(byReason(rows).earned_productive).toBe(40); // 120 menit → 4 blok
  });

  it('bonus bangun, tidur, dan streak (≥3 hari → +10% base)', () => {
    const rows = byReason(
      computeDailyLedger(
        input({ today: { ...input().today, wakeOnTime: true, sleepClean: true, streakDays: 3 } }),
      ),
    );
    expect(rows.bonus_wake).toBe(5);
    expect(rows.bonus_sleep).toBe(10);
    expect(rows.bonus_streak).toBe(6);
  });

  it('bonus 0 tetap ditulis supaya hitung ulang menimpa nilai lama', () => {
    const rows = byReason(computeDailyLedger(input()));
    expect(rows.bonus_wake).toBe(0);
    expect(rows.bonus_sleep).toBe(0);
    expect(rows.bonus_streak).toBe(0);
  });

  it('streak 2 hari belum dapat bonus', () => {
    const rows = byReason(
      computeDailyLedger(input({ today: { ...input().today, streakDays: 2 } })),
    );
    expect(rows.bonus_streak).toBe(0);
  });

  it('rollover hanya jika diaktifkan, maks 30', () => {
    const y = {
      remainingMinutes: 50,
      sleepViolationMinutes: 0,
      emergencyMinutes: 0,
      overuseMinutes: 0,
      missedHardEvents: 0,
      guardOffMinutes: 0,
    };
    expect(byReason(computeDailyLedger(input({ yesterday: y }))).rollover).toBeUndefined();
    const on = { ...settings, rollover: { enabled: true, maxMinutes: 30 } };
    expect(byReason(computeDailyLedger(input({ settings: on, yesterday: y }))).rollover).toBe(30);
  });

  it('penalti dari kejadian kemarin', () => {
    const rows = byReason(
      computeDailyLedger(
        input({
          yesterday: {
            remainingMinutes: 0,
            sleepViolationMinutes: 2,
            emergencyMinutes: 5,
            overuseMinutes: 3,
            missedHardEvents: 1,
            guardOffMinutes: 31,
          },
        }),
      ),
    );
    // Total 57 < base 60, jadi tidak ada yang terpotong batas pengaman.
    expect(rows.penalty_sleep_violation).toBe(-4);
    expect(rows.penalty_overuse).toBe(-13);
    expect(rows.penalty_missed_event).toBe(-10);
    expect(rows.penalty_guard_off).toBe(-30);
  });

  it('Guard mati tepat 30 menit belum dihukum', () => {
    const rows = byReason(
      computeDailyLedger(
        input({
          yesterday: {
            remainingMinutes: 0,
            sleepViolationMinutes: 0,
            emergencyMinutes: 0,
            overuseMinutes: 0,
            missedHardEvents: 0,
            guardOffMinutes: 30,
          },
        }),
      ),
    );
    expect(rows.penalty_guard_off).toBe(0);
  });

  it('total penalti tidak pernah melebihi base hari itu', () => {
    const rows = computeDailyLedger(
      input({
        yesterday: {
          remainingMinutes: 0,
          sleepViolationMinutes: 100,
          emergencyMinutes: 50,
          overuseMinutes: 0,
          missedHardEvents: 5,
          guardOffMinutes: 120,
        },
      }),
    );
    const penalties = rows
      .filter((r) => r.reason.startsWith('penalty_'))
      .reduce((sum, r) => sum + r.delta_minutes, 0);
    expect(penalties).toBe(-60);
    expect(rows.every((r) => r.delta_minutes >= -1440 && r.delta_minutes <= 1440)).toBe(true);
  });

  it('catatan base berisi rasio & pengali sebagai data (diterjemahkan di UI)', () => {
    const base = computeDailyLedger(
      input({ lastWeek: { weightedMinutes: 1120, targetMinutes: 1000 } }),
    ).find((r) => r.reason === 'base');
    expect(JSON.parse(base?.note ?? '{}')).toEqual({ ratio: 1.12, multiplier: 1.25 });
    expect(base?.delta_minutes).toBe(75);
  });
});
