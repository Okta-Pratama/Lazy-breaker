import { expect, it } from 'vitest';
import { parseNumber } from './parse-number';

it('menerima koma atau titik, dan menolak yang bukan angka', () => {
  expect(parseNumber(' 12,5 ')).toBe(12.5);
  expect(parseNumber('-8.25')).toBe(-8.25);
  expect(parseNumber('')).toBeNull();
  expect(parseNumber('10 px')).toBeNull();
});
