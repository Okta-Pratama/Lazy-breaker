import { describe, expect, it } from 'vitest';
import { adminActionSchema, quotaChanges, sameQuota } from './users';

describe('quotaChanges', () => {
  it('hanya menyebut yang berubah', () => {
    const same = { photosFrom: 5, photosTo: 5, messagesFrom: 20, messagesTo: 20 };
    expect(quotaChanges(same)).toEqual([]);
    expect(quotaChanges({ ...same, photosTo: 10 })).toEqual([{ part: 'photos', from: 5, to: 10 }]);
    expect(quotaChanges({ ...same, photosTo: 0, messagesTo: 0 })).toHaveLength(2);
  });
});

it('sameQuota membedakan jatah khusus dari jatah umum walau angkanya sama', () => {
  const quota = { photosPerDay: 5, messagesPerDay: 20 };
  expect(sameQuota(null, null)).toBe(true);
  expect(sameQuota(quota, null)).toBe(false);
  expect(sameQuota(quota, { ...quota })).toBe(true);
  expect(sameQuota(quota, { ...quota, messagesPerDay: 0 })).toBe(false);
});

it('riwayat jatah tanpa angkanya ditolak', () => {
  const base = {
    id: '9b000000-0000-4000-8000-000000000001',
    at: '2027-01-01T03:05:00.123456+00:00',
    by: null,
  };
  expect(adminActionSchema.safeParse({ ...base, action: 'disabled', detail: {} }).success).toBe(
    true,
  );
  expect(adminActionSchema.safeParse({ ...base, action: 'quota_set', detail: {} }).success).toBe(
    false,
  );
});
