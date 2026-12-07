/**
 * Token undangan yang dibuka sebelum masuk akun. Disimpan sementara di perangkat; setelah masuk
 * dan onboarding selesai, aplikasi kembali ke halaman undangan (seperti `redirect()->intended()`
 * di Laravel).
 */
const KEY = 'lb-pending-invite';

export function savePendingInvite(token: string): void {
  try {
    localStorage.setItem(KEY, token);
  } catch {
    // Mode privat / kuota penuh: pengguna cukup membuka tautannya lagi.
  }
}

export function takePendingInvite(): string | null {
  try {
    const token = localStorage.getItem(KEY);
    if (token) localStorage.removeItem(KEY);
    return token;
  } catch {
    return null;
  }
}
