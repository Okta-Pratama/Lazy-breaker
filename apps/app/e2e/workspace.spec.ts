import { expect, test, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@lazy-breaker/db';
import { finishOnboarding, signIn } from './support/app';
import { localSupabase } from './support/local-supabase';
import { newEmail, newPassword, serviceClient } from './support/test-data';

/**
 * Alur emas Fase 5 (06 §10): whiteboard dari template → tabel & teks → `.blb` tersimpan di
 * Storage → perubahan "perangkat lain" pada elemen berbeda tergabung otomatis; pada elemen
 * yang sama → salinan konflik, tidak ada yang hilang.
 *
 * "Perangkat lain" = klien Supabase kedua yang masuk dengan akun yang sama dan memakai RPC yang
 * sama dengan aplikasi. Peramban dibuat offline selama perangkat lain menyimpan, supaya urutan
 * kejadiannya pasti (coretan lokal berangkat dari versi lama).
 */

interface Element {
  id: string;
  type: string;
  version: number;
  versionNonce: number;
  isDeleted?: boolean;
  x: number;
  text?: string;
  customData?: { lbTable?: unknown; lbFormula?: { latex?: string } };
  [key: string]: unknown;
}
interface Blb {
  elements: Element[];
  [key: string]: unknown;
}

const BUCKET = 'whiteboard-files';

async function waitSaved(page: Page) {
  await expect(page.getByRole('status').filter({ hasText: /^Tersimpan$/ })).toBeVisible({
    timeout: 45_000,
  });
}

test('Workspace: template → tabel & teks → .blb di Storage → gabung per elemen → salinan konflik', async ({
  page,
}) => {
  const service = serviceClient();
  const email = newEmail('board');
  const password = newPassword();
  const created = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const userId = created.data.user.id;

  // Perangkat lain: klien biasa (anon key + sesi pengguna), tunduk pada RLS seperti aplikasi.
  const local = localSupabase();
  const other = createClient<Database>(local.url, local.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const login = await other.auth.signInWithPassword({ email, password });
  if (login.error) throw login.error;

  const serverBoard = async (id: string) => {
    const row = await other
      .from('whiteboards')
      .select('title, version, scene_path')
      .eq('id', id)
      .maybeSingle();
    if (row.error) throw row.error;
    // Baris papan baru menyusul lewat sync; sebelum itu dianggap belum tersimpan.
    if (!row.data) return { title: '', version: 0, scene_path: null, blb: null };
    const path = row.data.scene_path;
    if (!path) return { ...row.data, blb: null };
    const file = await other.storage.from(BUCKET).download(path);
    if (file.error) throw file.error;
    return { ...row.data, blb: JSON.parse(await file.data.text()) as Blb };
  };
  const live = (blb: Blb | null) => (blb?.elements ?? []).filter((e) => !e.isDeleted);

  /** Simpan versi baru dari "perangkat lain": unggah .blb lalu RPC dengan versi dasar. */
  const otherSave = async (id: string, title: string, base: number, blb: Blb) => {
    const path = `${userId}/${id}/scene-v${String(base + 1)}-e2eother.blb`;
    const up = await other.storage
      .from(BUCKET)
      .upload(path, new Blob([JSON.stringify(blb)], { type: 'application/json' }), {
        contentType: 'application/json',
      });
    if (up.error) throw up.error;
    const saved = await other.rpc('save_whiteboard_file', {
      p_id: id,
      p_title: title,
      p_scene_path: path,
      p_base_version: base,
    });
    if (saved.error) throw saved.error;
    return saved.data;
  };

  await signIn(page, email, password);
  await finishOnboarding(page);

  // 1. Whiteboard baru dari template Rangkuman materi.
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Papan tulis/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Papan tulis baru' });
  await sheet.getByText('Rangkuman materi').click();
  await sheet.getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page).toHaveURL(/\/workspace\/[0-9a-f-]{36}$/);
  const boardId = page.url().split('/').pop() ?? '';
  const canvas = page.locator('.excalidraw');
  await expect(canvas).toBeVisible();

  // 2. Tabel 3×3 lewat tool Tabel, lalu teks di area kosong.
  await page.getByRole('button', { name: 'Tabel' }).click();
  const table = page.getByRole('dialog', { name: 'Sisipkan tabel' });
  await table.getByLabel('Baris', { exact: true }).fill('3');
  await table.getByLabel('Kolom', { exact: true }).fill('3');
  await table.getByRole('button', { name: 'Sisipkan' }).click();
  await expect(table).toBeHidden();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('kanvas tidak terlihat');
  await page.mouse.click(box.x + box.width * 0.8, box.y + box.height * 0.7);
  await page.keyboard.press('t');
  await page.mouse.click(box.x + box.width * 0.8, box.y + box.height * 0.7);
  await page.keyboard.type('Catatan E2E');
  await page.keyboard.press('Escape');

  // Rumus lewat papan ketiknya (MathLive), digambar MathJax, lalu diubah dengan Enter.
  await page.getByRole('button', { name: 'Rumus' }).click();
  const formula = page.getByRole('dialog', { name: 'Sisipkan rumus' });
  await expect(formula.locator('math-field')).toBeVisible();
  await formula.getByRole('button', { name: 'Akar', exact: true }).click();
  await formula.getByRole('button', { name: 'Sisipkan' }).click();
  await expect(formula.getByRole('alert')).toHaveText('Isi dulu kotak yang masih kosong.');
  await formula.getByRole('button', { name: '9', exact: true }).click();
  await formula.getByRole('button', { name: 'Sisipkan' }).click();
  await expect(formula).toBeHidden();
  await page.getByRole('button', { name: 'Ubah rumus' }).click();
  const editFormula = page.getByRole('dialog', { name: 'Ubah rumus' });
  await expect(editFormula.locator('math-field')).toBeFocused();
  await page.keyboard.press('End');
  await page.keyboard.type('+1/2', { delay: 50 });
  await page.keyboard.press('Enter');
  await expect(editFormula).toBeHidden();

  // 3. Keluar dari editor = simpan ke server → .blb berisi tabel & teks.
  await page.getByRole('link', { name: 'Kembali ke daftar papan tulis' }).click();
  await expect
    .poll(
      async () => {
        const board = await serverBoard(boardId);
        const elements = live(board.blb);
        return {
          path: board.scene_path?.startsWith(`${userId}/${boardId}/scene-v`) ?? false,
          table: elements.some((e) => e.customData?.lbTable !== undefined),
          text: elements.some((e) => e.type === 'text' && e.text === 'Catatan E2E'),
          formula: elements
            .filter((e) => e.type === 'image')
            .map((e) => e.customData?.lbFormula?.latex),
        };
      },
      { timeout: 45_000 },
    )
    .toEqual({ path: true, table: true, text: true, formula: ['\\sqrt9+\\frac12'] });
  // Gambar rumusnya ikut terunggah, supaya tampil di perangkat lain.
  const stored = await other.storage.from(BUCKET).list(`${userId}/${boardId}`);
  expect(stored.data?.some((f) => f.name.endsWith('.svg'))).toBe(true);

  // 4. Elemen berbeda: perangkat lain menambah persegi, peramban (offline) juga menambah satu.
  await page.goto(`/workspace/${boardId}`);
  await waitSaved(page);
  const before = await serverBoard(boardId);
  if (!before.blb) throw new Error('papan belum tersimpan');
  await page.context().setOffline(true);
  // Tombol alat Excalidraw = radio tersembunyi di dalam label.
  await page.getByTestId('toolbar-rectangle').check({ force: true });
  const box2 = await canvas.boundingBox();
  if (!box2) throw new Error('kanvas tidak terlihat');
  // Area kosong di kanan bawah (template & tabel ada di tengah).
  await page.mouse.move(box2.x + box2.width * 0.75, box2.y + box2.height * 0.55);
  await page.mouse.down();
  await page.mouse.move(box2.x + box2.width * 0.85, box2.y + box2.height * 0.65, { steps: 8 });
  await page.mouse.up();
  await expect(
    page.getByRole('status').filter({ hasText: 'Tersimpan di perangkat' }),
  ).toBeVisible();

  const template = live(before.blb).find((e) => e.type === 'rectangle');
  if (!template) throw new Error('tidak ada persegi untuk disalin');
  const remoteRect: Element = {
    ...template,
    id: 'e2e-perangkat-lain',
    x: template.x + 2000,
    groupIds: [],
    boundElements: null,
    customData: undefined,
    version: 1,
    versionNonce: 4242,
  };
  await otherSave(boardId, before.title, before.version, {
    ...before.blb,
    elements: [...before.blb.elements, remoteRect],
  });

  await page.context().setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect
    .poll(
      async () => {
        const board = await serverBoard(boardId);
        const elements = live(board.blb);
        return {
          version: board.version > before.version + 1,
          remote: elements.some((e) => e.id === 'e2e-perangkat-lain'),
          mine: elements.filter((e) => e.type === 'rectangle').length,
        };
      },
      { timeout: 45_000 },
    )
    .toEqual({
      version: true,
      remote: true,
      // Persegi template + sel tabel + persegi perangkat lain + persegi baru di peramban.
      mine: live(before.blb).filter((e) => e.type === 'rectangle').length + 2,
    });
  await waitSaved(page);
  // Tidak ada salinan konflik untuk perubahan di elemen berbeda.
  await expect(page.getByRole('alert')).toBeHidden();

  // Papannya masih terbuka: benda perangkat lain ikut tampil, jadi simpanan berikutnya tidak
  // menghapusnya, dan langkah sebelum digabung tetap bisa diurungkan.
  await page.getByTestId('toolbar-rectangle').check({ force: true });
  await page.mouse.move(box2.x + box2.width * 0.75, box2.y + box2.height * 0.75);
  await page.mouse.down();
  await page.mouse.move(box2.x + box2.width * 0.85, box2.y + box2.height * 0.85, { steps: 8 });
  await page.mouse.up();
  const rectangles = async () => {
    const elements = live((await serverBoard(boardId)).blb);
    return {
      remote: elements.some((e) => e.id === 'e2e-perangkat-lain'),
      mine: elements.filter((e) => e.type === 'rectangle').length,
    };
  };
  const own = live(before.blb).filter((e) => e.type === 'rectangle').length;
  await expect.poll(rectangles, { timeout: 45_000 }).toEqual({ remote: true, mine: own + 3 });
  await page.keyboard.press('ControlOrMeta+z');
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(rectangles, { timeout: 45_000 }).toEqual({ remote: true, mine: own + 1 });
  await waitSaved(page);

  // 5. Elemen yang sama: perangkat lain mengubah teks E2E, peramban (offline) menghapus semua.
  const merged = await serverBoard(boardId);
  if (!merged.blb) throw new Error('papan belum tersimpan');
  await page.context().setOffline(true);
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.8);
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await expect(
    page.getByRole('status').filter({ hasText: 'Tersimpan di perangkat' }),
  ).toBeVisible();
  await otherSave(boardId, merged.title, merged.version, {
    ...merged.blb,
    elements: merged.blb.elements.map((e) =>
      e.type === 'text' && e.text === 'Catatan E2E'
        ? { ...e, text: 'Diubah perangkat lain', version: e.version + 1, versionNonce: 777 }
        : e,
    ),
  });
  await page.context().setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));

  // Editor memuat versi server dan menawarkan salinan konflik berisi versi lokal.
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('salinan konflik', { timeout: 45_000 });
  await expect(alert.getByRole('link', { name: 'Buka salinan' })).toBeVisible();
  const after = await serverBoard(boardId);
  expect(live(after.blb).some((e) => e.text === 'Diubah perangkat lain')).toBe(true);

  // Salinan konflik ada di daftar (tersimpan di server setelah sync).
  await expect
    .poll(
      async () => {
        const { data } = await other
          .from('whiteboards')
          .select('title')
          .is('deleted_at', null)
          .like('title', '%salinan konflik%');
        return (data ?? []).length;
      },
      { timeout: 45_000 },
    )
    .toBe(1);
});
