import { readFileSync } from 'node:fs';
import { COACH_BUNDLE, coachSourceHash } from '../../coach-bundle-hash';

describe('bundle AI Coach untuk Edge Function', () => {
  it('sesuai sumber core terbaru (jalankan `pnpm coach:bundle` bila gagal)', () => {
    const header = readFileSync(COACH_BUNDLE, 'utf8').split('\n', 2)[1];
    expect(header).toBe(`// source-hash: ${coachSourceHash()}`);
  });
});
