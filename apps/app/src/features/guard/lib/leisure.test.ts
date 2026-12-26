import { expect, it } from 'vitest';
import { baseChoices, basePatch } from './leisure';

it('jatah lama yang diketik sendiri tetap ada di pilihannya', () => {
  expect(baseChoices(60)).toEqual([15, 30, 45, 60, 90, 120, 180]);
  expect(baseChoices(75)).toEqual([15, 30, 45, 60, 75, 90, 120, 180]);
});

it('batas penyesuaian ikut bergeser supaya jatah yang dipilih benar-benar berlaku', () => {
  const limits = { minDailyMinutes: 30, maxDailyMinutes: 90 };
  expect(basePatch(limits, 60)).toEqual({
    baseDailyMinutes: 60,
    minDailyMinutes: 30,
    maxDailyMinutes: 90,
  });
  expect(basePatch(limits, 180)).toMatchObject({ minDailyMinutes: 30, maxDailyMinutes: 180 });
  expect(basePatch(limits, 15)).toMatchObject({ minDailyMinutes: 15, maxDailyMinutes: 90 });
});
