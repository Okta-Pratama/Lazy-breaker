import { cleanupE2eData } from './support/test-data';

/** Akun, buku, katalog, dan file uji tidak boleh tertinggal di database lokal. */
export default async function globalTeardown(): Promise<void> {
  await cleanupE2eData();
}
