import { readFileSync } from 'node:fs';
import { coachSourceHash, FUNCTION_BUNDLES } from '../../coach-bundle-hash';

describe('bundle core untuk Edge Function', () => {
  it.each(Object.entries(FUNCTION_BUNDLES))(
    '%s sesuai sumber core terbaru (jalankan `pnpm coach:bundle` bila gagal)',
    (_, path) => {
      const header = readFileSync(path, 'utf8').split('\n', 2)[1];
      expect(header).toBe(`// source-hash: ${coachSourceHash()}`);
    },
  );
});
