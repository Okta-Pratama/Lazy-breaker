import { defaultUserSettings } from '@lazy-breaker/core';
import { describe, expect, it } from 'vitest';
import { demoRules, demoTicks, stepDemo, type DemoAction, type DemoState } from './guard-demo';

const rules = demoRules(defaultUserSettings().guard);
const START: DemoState = { step: 'blocked' };
const run = (actions: DemoAction[], from: DemoState = START) =>
  actions.reduce((state, action) => stepDemo(state, action, rules), from);
const times = (n: number): DemoAction[] => Array.from({ length: n }, () => 'tick');
const count = (state: DemoState, kind: string) =>
  demoTicks(state, rules).filter((tick) => tick === kind).length;

describe('contoh Lazy Guard di landing', () => {
  it('memakai aturan bawaan aplikasi, bukan angka karangan', () => {
    expect(rules).toEqual({
      baseMinutes: 60,
      focusMinutes: 30,
      rewardMinutes: 10,
      waitSeconds: 30,
      grantMinutes: 5,
      costMinutes: 10,
    });
  });

  it('memaksa: tunggu sampai habis dan centang dulu, baru terbuka', () => {
    const waiting = run(['emergency', ...times(29), 'agree']);
    expect(run(['open'], waiting)).toEqual(waiting);
    const ready = run(['tick'], waiting);
    expect(run(['agree', 'open'], ready)).toMatchObject({ step: 'waiting', agreed: false });
    expect(run(['open'], ready)).toEqual({ step: 'opened' });
  });

  it('hitungan berhenti di batasnya walau ditunggu lebih lama', () => {
    expect(run(['emergency', ...times(90)])).toMatchObject({ passed: 30 });
  });

  it('fokus sampai selesai mendapat Waktu Santai, juga bila berubah pikiran saat menunggu', () => {
    expect(run(['focus', ...times(29)])).toEqual({ step: 'focusing', passed: 29 });
    expect(run(['focus', ...times(30)])).toEqual({ step: 'earned' });
    expect(run(['emergency', 'tick', 'focus'])).toEqual({ step: 'focusing', passed: 0 });
  });

  it('bisa diulang, dan langkah yang tidak berlaku diabaikan', () => {
    expect(run(['focus', ...times(30), 'again'])).toEqual(START);
    expect(run(['tick', 'agree', 'open'])).toEqual(START);
  });

  it('jumlah garis sama dengan angka yang tertulis', () => {
    expect(count(START, 'on')).toBe(60);

    const waiting = run(['emergency', ...times(12)]);
    expect(count(waiting, 'on')).toBe(12);
    expect(count(waiting, 'off')).toBe(18);

    const opened: DemoState = { step: 'opened' };
    expect([count(opened, 'on'), count(opened, 'cut')]).toEqual([5, 10]);

    const earned: DemoState = { step: 'earned' };
    expect([count(earned, 'on'), count(earned, 'earned')]).toEqual([30, 10]);

    // Kedua akhir cerita memakai skala yang sama, jadi panjang garisnya bisa dibandingkan.
    expect(demoTicks(opened, rules)).toHaveLength(60);
    expect(demoTicks(earned, rules)).toHaveLength(60);
  });
});
