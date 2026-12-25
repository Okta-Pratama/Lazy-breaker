import type { Database } from '@lazy-breaker/db';
import { expect, test, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { finishOnboarding, signIn } from './support/app';
import { localSupabase } from './support/local-supabase';
import { newEmail, newPassword, serviceClient } from './support/test-data';

/**
 * Papan rancangan (06 §4.2, About #176): A menggambar bingkai di papan tulis tim dan memasangnya
 * di kartu → B (Editor) melihat sampulnya, membuka papan A, dan mengubah isinya → sampul di layar
 * A ikut berubah. Ruang, papan tugas, dan kartunya disiapkan lewat API.
 */
async function newUser(role: string) {
  const email = newEmail(role);
  const password = newPassword();
  const service = serviceClient();
  const created = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const local = localSupabase();
  const client = createClient<Database>(local.url, local.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  return { email, password, id: created.data.user.id, client };
}

const must = <T>(result: { data: T; error: { message: string } | null }): NonNullable<T> => {
  if (result.error || result.data === null || result.data === undefined) {
    throw new Error(result.error?.message ?? 'kosong');
  }
  return result.data;
};

/** Tarik dari satu titik ke titik lain dengan alat bertombol `key`. */
async function draw(page: Page, key: string, from: [number, number], to: [number, number]) {
  await page.keyboard.press(key);
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 8 });
  await page.mouse.up();
}

test('Rancangan: bingkai papan tim jadi sampul kartu, dan ikut berubah saat anggota lain menyunting', async ({
  browser,
}) => {
  // Beberapa kali menunggu simpan otomatis (10 detik) dan sync dari dua orang.
  test.setTimeout(240_000);
  const a = await newUser('frame-owner');
  const b = await newUser('frame-editor');
  const own = { user_id: a.id };
  const space = must(
    await a.client
      .from('spaces')
      .insert({ ...own, kind: 'team', name: 'Tim Desain' })
      .select('id')
      .single(),
  );
  const inSpace = { ...own, space_id: space.id };
  const board = must(
    await a.client
      .from('boards')
      .insert({ ...inSpace, title: 'Aplikasi Toko' })
      .select('id')
      .single(),
  );
  const column = must(
    await a.client
      .from('board_columns')
      .insert({ ...inSpace, board_id: board.id, title: 'Dikerjakan', position: 1 })
      .select('id')
      .single(),
  );
  must(
    await a.client
      .from('cards')
      .insert({
        ...inSpace,
        board_id: board.id,
        column_id: column.id,
        title: 'Halaman masuk',
        position: 1,
      })
      .select('id')
      .single(),
  );
  const whiteboard = must(
    await a.client
      .from('whiteboards')
      .insert({ ...inSpace, title: 'Rancangan' })
      .select('id')
      .single(),
  );
  const invite = must(
    await a.client.rpc('create_space_invite', { p_space: space.id, p_role: 'editor' }).single(),
  );
  must(await b.client.rpc('accept_space_invite', { p_token: invite.token }));

  const open = async (user: typeof a) => {
    const page = await (await browser.newContext()).newPage();
    await signIn(page, user.email, user.password);
    await finishOnboarding(page);
    return page;
  };
  const [pageA, pageB] = [await open(a), await open(b)];
  const boardUrl = `/focus/boards/${board.id}`;

  // A menggambar satu bingkai dan isinya.
  await pageA.goto(`/workspace/${whiteboard.id}`);
  await expect(pageA.locator('.excalidraw canvas').first()).toBeVisible();
  await pageA.mouse.click(1000, 600);
  await draw(pageA, 'f', [400, 200], [600, 600]);
  await draw(pageA, 'r', [430, 250], [570, 300]);
  // "Tersimpan" sudah tertulis sejak papan dibuka, jadi yang ditunggu berkasnya di server.
  await expect
    .poll(
      async () =>
        must(
          await a.client
            .from('whiteboards')
            .select('id, scene_path')
            .eq('id', whiteboard.id)
            .single(),
        ).scene_path,
      { timeout: 45_000 },
    )
    .not.toBeNull();

  // A memasangnya di kartu.
  await pageA.goto(boardUrl);
  await pageA.getByRole('button', { name: 'Buka kartu Halaman masuk' }).click();
  await pageA.getByRole('button', { name: 'Pilih gambar' }).click();
  const picker = pageA.getByRole('dialog', { name: 'Pilih gambar rancangan' });
  await expect(picker.getByRole('radio', { name: 'Bingkai 1' })).toBeChecked();
  await picker.getByRole('button', { name: 'Pasang' }).click();
  await expect(picker).toBeHidden();
  await pageA.getByRole('button', { name: 'Simpan' }).click();
  const coverA = pageA.getByRole('listitem').filter({ hasText: 'Halaman masuk' }).locator('img');
  await expect(coverA).toBeVisible();

  const frame = async () => {
    const rows = must(
      await b.client
        .from('whiteboard_frames')
        .select('image_path, scene_version')
        .eq('whiteboard_id', whiteboard.id),
    );
    return rows[0];
  };
  await expect
    .poll(async () => (await frame())?.image_path ?? '', { timeout: 45_000 })
    .toContain(a.id);

  // B melihat sampulnya, membuka papan A lewat kartu, dan mengubah isinya.
  await pageB.goto(boardUrl);
  const coverB = pageB.getByRole('listitem').filter({ hasText: 'Halaman masuk' }).locator('img');
  await expect(coverB).toBeVisible({ timeout: 45_000 });
  expect(
    await coverB.evaluate((img: HTMLImageElement) => img.decode().then(() => img.naturalWidth)),
  ).toBeGreaterThan(100);
  await pageB.getByRole('button', { name: 'Buka kartu Halaman masuk' }).click();
  await pageB.getByRole('link', { name: /Rancangan/ }).click();
  await expect(pageB).toHaveURL(/\?frame=/);
  await expect(pageB.locator('.excalidraw canvas').first()).toBeVisible();
  await pageB.waitForTimeout(1500);
  const before = await coverA.getAttribute('src');
  // Bingkainya disorot di tengah layar. Klik dulu di tempat kosong agar tombol sampai ke kanvas.
  await pageB.mouse.click(1100, 550);
  await draw(pageB, 'r', [600, 420], [680, 470]);
  await expect
    .poll(async () => (await frame())?.image_path ?? '', { timeout: 60_000 })
    .toContain(b.id);

  // Sampul di layar A ikut berubah tanpa memuat ulang.
  await expect.poll(() => coverA.getAttribute('src'), { timeout: 45_000 }).not.toBe(before);

  // Bingkainya dihapus dari papan: kartunya tetap ada, sampulnya hilang, alasannya tertulis.
  await pageB.mouse.click(1100, 550);
  await pageB.keyboard.press('ControlOrMeta+a');
  await pageB.keyboard.press('Delete');
  await expect(coverA).toBeHidden({ timeout: 60_000 });
  await pageA.getByRole('button', { name: 'Buka kartu Halaman masuk' }).click();
  await expect(pageA.getByText(/Bingkainya sudah dihapus dari papan/)).toBeVisible();
});

test('Rancang: bingkai HP, komponen diklik dan ditarik, tersimpan di dalam bingkainya', async ({
  page,
}) => {
  const a = await newUser('design');
  await signIn(page, a.email, a.password);
  await finishOnboarding(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Buat baru' }).click();
  await page.getByRole('button', { name: 'Papan tulis' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page).toHaveURL(/\/workspace\/[0-9a-f-]{36}$/);
  const id = page.url().split('/').pop() ?? '';
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();

  await page.getByRole('button', { name: 'Rancang' }).click();
  const panel = page.getByRole('complementary', { name: 'Rancang' });
  await panel.getByRole('button', { name: 'HP' }).click();
  await panel.getByRole('button', { name: 'Tombol' }).click();
  // Kanvas langsung menerima keyboard: yang baru disisipkan bisa dihapus, lalu diurungkan.
  await page.waitForTimeout(700);
  await page.keyboard.press('Delete');
  await page.keyboard.press('ControlOrMeta+z');
  const canvas = page.locator('.excalidraw canvas').last();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('kanvas tidak terlihat');
  // Bingkainya dipusatkan di antara panel gaya (232 px) dan panel Rancang.
  await panel.getByRole('button', { name: 'Kartu' }).dragTo(canvas, {
    targetPosition: { x: 232 + (box.width - 232) / 2, y: box.height * 0.6 },
  });

  interface Saved {
    id: string;
    type: string;
    name?: string;
    text?: string;
    frameId?: string | null;
    isDeleted?: boolean;
  }
  const contents = async () => {
    const row = await a.client.from('whiteboards').select('scene_path').eq('id', id).maybeSingle();
    if (!row.data?.scene_path) return null;
    const file = await a.client.storage.from('whiteboard-files').download(row.data.scene_path);
    if (file.error) return null;
    const { elements } = JSON.parse(await file.data.text()) as { elements: Saved[] };
    const live = elements.filter((e) => !e.isDeleted);
    const frame = live.find((e) => e.type === 'frame');
    return {
      frame: frame?.name,
      texts: live
        .flatMap((e) => (e.type === 'text' && e.frameId === frame?.id ? [e.text] : []))
        // Urungkan menggeser urutan lapisan; di sini hanya isinya yang diperiksa.
        .sort(),
      outside: live.filter((e) => e.type !== 'frame' && e.frameId !== frame?.id).length,
    };
  };
  await expect
    .poll(contents, { timeout: 45_000 })
    .toEqual({ frame: 'HP', texts: ['Judul kartu', 'Tombol'], outside: 0 });
});
