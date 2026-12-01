import type { TFunction } from 'i18next';
import type { AuthErrorReason } from '@/app/data/auth-service';

/** Pesan error yang tidak menyalahkan dan selalu memberi jalan keluar (09 §8). */
export function authErrorMessage(t: TFunction, reason: AuthErrorReason): string {
  return t(`auth.errors.${reason}`);
}
