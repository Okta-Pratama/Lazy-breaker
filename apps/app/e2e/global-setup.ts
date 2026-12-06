import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeTestPdf } from './support/make-pdf';
import { cleanupE2eData, newEmail, newPassword, serviceClient } from './support/test-data';

/**
 * Menyiapkan Supabase LOKAL untuk E2E: sisa run sebelumnya dibersihkan, akun admin dibuat
 * (admin hanya bisa dibuat lewat SQL/service key, About #62), dan PDF uji ditulis ke `.tmp/`.
 * Nilai untuk tes dikirim lewat `process.env` (diwariskan ke worker Playwright).
 */
export default async function globalSetup(): Promise<void> {
  await cleanupE2eData();

  const service = serviceClient();
  const email = newEmail('admin');
  const password = newPassword();
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  const admin = await service.from('app_admins').insert({ user_id: data.user.id });
  if (admin.error) throw admin.error;

  const dir = fileURLToPath(new URL('./.tmp/', import.meta.url));
  mkdirSync(dir, { recursive: true });
  const pdfPath = `${dir}buku-uji-e2e.pdf`;
  writeFileSync(
    pdfPath,
    makeTestPdf({ title: 'Buku Uji E2E', author: 'Tim Lazy Breaker', pages: 8 }),
  );

  process.env.E2E_ADMIN_EMAIL = email;
  process.env.E2E_ADMIN_PASSWORD = password;
  process.env.E2E_PDF = pdfPath;
}
