import { spaceErrorCode } from '@lazy-breaker/core';
import { SpacesRemoteError } from '@lazy-breaker/db';
import type { TFunction } from 'i18next';

/** Pesan yang bisa dibaca pengguna untuk error aksi ruang tim (RPC atau sync). */
export function spaceErrorMessage(t: TFunction, error: unknown): string {
  if (error instanceof SpacesRemoteError) return t(`spaces.errors.${error.code}`);
  const code = spaceErrorCode(error instanceof Error ? error.message : String(error));
  return t(`spaces.errors.${code}`);
}
