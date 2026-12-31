import { expect, type Page } from '@playwright/test';

export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} tidak diisi global-setup`);
  return value;
}

export async function signIn(page: Page, email: string, password: string) {
  await page.goto('/auth/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Kata sandi').fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).not.toHaveURL(/\/auth\//);
}

/** Akun baru selalu lewat onboarding 4 langkah; nilai bawaan cukup untuk tes. */
export async function finishOnboarding(page: Page) {
  await expect(page).toHaveURL(/\/onboarding/);
  for (const step of ['timezone', 'schedule', 'target']) {
    await expect(page).toHaveURL(new RegExp(`/onboarding/${step}`));
    await page.getByRole('button', { name: 'Lanjut' }).click();
  }
  await page.getByRole('button', { name: 'Mulai pakai Lazybreaker' }).click();
  await expect(page).toHaveURL(/\/$/);
}

export async function signOut(page: Page) {
  await page.goto('/settings/account');
  await page.getByRole('button', { name: 'Keluar', exact: true }).click();
  // Yang belum terkirim mengubah tulisan tombolnya menjadi "Tetap keluar".
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: /keluar/i })
    .click();
  await expect(page).toHaveURL(/\/welcome|\/onboarding|\/auth\//);
}
