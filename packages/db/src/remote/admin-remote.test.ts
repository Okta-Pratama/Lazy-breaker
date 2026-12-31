import { expect, it } from 'vitest';
import { AdminError, unwrapAdminReply } from './admin-remote';

it('sebab penolakan server diteruskan, yang tidak dikenal jadi gagal biasa', () => {
  const reason = (status: number, message: string) => {
    try {
      unwrapAdminReply({ data: null, error: { message }, status });
    } catch (error) {
      return error instanceof AdminError ? error.reason : error;
    }
    return 'tidak ditolak';
  };
  expect(reason(400, 'confirm_password')).toBe('confirm_password');
  expect(reason(400, 'last_admin')).toBe('last_admin');
  expect(reason(403, 'hanya admin')).toBe('failed');
  expect(reason(0, 'TypeError: Failed to fetch')).toBe('offline');
  expect(unwrapAdminReply({ data: 1, error: null, status: 200 })).toBe(1);
});
