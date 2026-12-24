import type { GuardSettings } from '@lazy-breaker/core';

export interface DemoRules {
  baseMinutes: number;
  focusMinutes: number;
  rewardMinutes: number;
  waitSeconds: number;
  grantMinutes: number;
  /** Potongan Waktu Santai besok. */
  costMinutes: number;
}

export function demoRules(guard: GuardSettings): DemoRules {
  return {
    baseMinutes: guard.baseDailyMinutes,
    focusMinutes: guard.earn.blockMinutes,
    rewardMinutes: guard.earn.rewardMinutes,
    waitSeconds: guard.emergency.waitSeconds,
    grantMinutes: guard.emergency.grantMinutes,
    costMinutes: guard.emergency.grantMinutes * guard.penalty.emergencyMultiplier,
  };
}

export type DemoState =
  | { step: 'blocked' }
  /** `passed` dalam detik: menunggunya sungguhan, karena repotnya memang di situ. */
  | { step: 'waiting'; passed: number; agreed: boolean }
  | { step: 'opened' }
  /** `passed` dalam menit fokus, yang dipercepat. */
  | { step: 'focusing'; passed: number }
  | { step: 'earned' };

export type DemoAction = 'emergency' | 'agree' | 'open' | 'focus' | 'tick' | 'again';

/** Dua cara membuka aplikasi yang terkunci: memaksa, atau mengumpulkan menitnya. */
export function stepDemo(state: DemoState, action: DemoAction, rules: DemoRules): DemoState {
  switch (state.step) {
    case 'blocked':
      if (action === 'emergency') return { step: 'waiting', passed: 0, agreed: false };
      if (action === 'focus') return { step: 'focusing', passed: 0 };
      return state;
    case 'waiting':
      if (action === 'tick') {
        return { ...state, passed: Math.min(rules.waitSeconds, state.passed + 1) };
      }
      if (action === 'agree') return { ...state, agreed: !state.agreed };
      if (action === 'focus') return { step: 'focusing', passed: 0 };
      if (action === 'open' && canOpen(state, rules)) return { step: 'opened' };
      return state;
    case 'focusing': {
      if (action !== 'tick') return state;
      const passed = state.passed + 1;
      return passed >= rules.focusMinutes ? { step: 'earned' } : { step: 'focusing', passed };
    }
    case 'opened':
    case 'earned':
      return action === 'again' ? { step: 'blocked' } : state;
  }
}

export function canOpen(state: DemoState, rules: DemoRules): boolean {
  return state.step === 'waiting' && state.agreed && state.passed >= rules.waitSeconds;
}

export type DemoTick = 'on' | 'off' | 'earned' | 'cut' | 'none';

/** Satu garis per menit, kecuali saat menunggu: satu garis per detik. */
export function demoTicks(state: DemoState, rules: DemoRules): DemoTick[] {
  const { focusMinutes, rewardMinutes, grantMinutes, costMinutes } = rules;
  const fill = (n: number, kind: DemoTick) => Array.from({ length: n }, () => kind);
  if (state.step === 'waiting') {
    return [...fill(state.passed, 'on'), ...fill(rules.waitSeconds - state.passed, 'off')];
  }
  // Skalanya tetap satu jatah penuh, supaya panjang garis di tiap akhir cerita bisa dibandingkan.
  const size = Math.max(
    rules.baseMinutes,
    focusMinutes + rewardMinutes,
    grantMinutes + costMinutes,
  );
  const pad = (ticks: DemoTick[]) => [...ticks, ...fill(size - ticks.length, 'none')];
  switch (state.step) {
    case 'blocked':
      return pad(fill(rules.baseMinutes, 'on'));
    case 'opened':
      return pad([...fill(grantMinutes, 'on'), ...fill(costMinutes, 'cut')]);
    case 'focusing':
      return pad([...fill(state.passed, 'on'), ...fill(focusMinutes - state.passed, 'off')]);
    case 'earned':
      return pad([...fill(focusMinutes, 'on'), ...fill(rewardMinutes, 'earned')]);
  }
}
