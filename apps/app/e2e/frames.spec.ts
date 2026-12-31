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
  await pageA.mouse.click(960, 650);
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
  await pageA.getByRole('button', { name: 'Buka tugas Halaman masuk' }).click();
  await pageA.getByRole('button', { name: 'Gambar, buku, dan perkiraan waktu' }).click();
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
  await pageB.getByRole('button', { name: 'Buka tugas Halaman masuk' }).click();
  await pageB.getByRole('link', { name: /Rancangan/ }).click();
  await expect(pageB).toHaveURL(/\?frame=/);
  await expect(pageB.locator('.excalidraw canvas').first()).toBeVisible();
  await pageB.waitForTimeout(1500);
  const before = await coverA.getAttribute('src');
  // Bingkainya disorot di tengah layar. Klik dulu di tempat kosong agar tombol sampai ke kanvas.
  await pageB.mouse.click(960, 650);
  await draw(pageB, 'r', [470, 420], [540, 470]);
  await expect
    .poll(async () => (await frame())?.image_path ?? '', { timeout: 60_000 })
    .toContain(b.id);

  // Sampul di layar A ikut berubah tanpa memuat ulang.
  await expect.poll(() => coverA.getAttribute('src'), { timeout: 45_000 }).not.toBe(before);

  // Bingkainya dihapus dari papan: kartunya tetap ada, sampulnya hilang, alasannya tertulis.
  await pageB.mouse.click(960, 650);
  await pageB.keyboard.press('ControlOrMeta+a');
  await pageB.keyboard.press('Delete');
  await expect(coverA).toBeHidden({ timeout: 60_000 });
  await pageA.getByRole('button', { name: 'Buka tugas Halaman masuk' }).click();
  await expect(pageA.getByText(/Bingkainya sudah dihapus dari papan/)).toBeVisible();
});

test('Rancang: bingkai HP, komponen diklik dan ditarik, tersimpan di dalam bingkainya', async ({
  page,
}) => {
  const a = await newUser('design');
  await signIn(page, a.email, a.password);
  await finishOnboarding(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Papan tulis/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page).toHaveURL(/\/workspace\/[0-9a-f-]{36}$/);
  const id = page.url().split('/').pop() ?? '';
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();

  // Di laptop panelnya sudah terbuka, di tab Gaya.
  const panel = page.getByRole('complementary', { name: 'Rancang' });
  await panel.getByRole('button', { name: 'Komponen' }).click();
  await panel.getByRole('button', { name: 'HP' }).click();
  await panel.getByRole('button', { name: 'Tombol' }).click();
  // Kanvas langsung menerima keyboard: yang baru disisipkan bisa dihapus, lalu diurungkan.
  await page.waitForTimeout(700);
  await page.keyboard.press('Delete');
  await page.keyboard.press('ControlOrMeta+z');
  const canvas = page.locator('.excalidraw canvas').last();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('kanvas tidak terlihat');
  await panel.getByRole('button', { name: 'Kartu', exact: true }).dragTo(canvas, {
    targetPosition: { x: box.width / 2, y: box.height * 0.6 },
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

test('Lapisan: urutan, sembunyi, kunci, dan nama tersimpan; pindah bingkai dengan menarik', async ({
  page,
}) => {
  const a = await newUser('layers');
  await signIn(page, a.email, a.password);
  await finishOnboarding(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Papan tulis/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();

  const design = page.getByRole('complementary', { name: 'Rancang' });
  await design.getByRole('button', { name: 'Komponen' }).click();
  for (const name of ['HP', 'Isian', 'Tombol', 'Laptop']) {
    await design.getByRole('button', { name }).click();
    await page.waitForTimeout(600);
  }
  await page.getByRole('button', { name: 'Lapisan', exact: true }).click();
  const layers = page.getByRole('complementary', { name: 'Lapisan' });
  const names = () => layers.getByRole('listitem').allInnerTexts();
  await expect.poll(names).toEqual(['Laptop', 'HP']);
  await layers.getByRole('button', { name: 'Isi HP', exact: true }).click();
  await expect.poll(names).toEqual(['Laptop', 'HP', 'Tombol', 'Nama isian']);

  // Ke bingkai lain dengan menarik pegangannya, lalu diurungkan dari kanvas.
  const row = (name: string) => layers.getByRole('button', { name, exact: true });
  await row('Tombol').click();
  const drag = async (name: string, to: string) => {
    const from = await layers.getByRole('button', { name: `Geser ${name},` }).boundingBox();
    const over = await row(to).boundingBox();
    if (!from || !over) throw new Error('baris tidak terlihat');
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(over.x + 40, over.y + over.height / 2, { steps: 8 });
    await page.mouse.up();
  };
  await drag('Tombol', 'Laptop');
  await expect.poll(names).toEqual(['Laptop', 'Tombol', 'HP', 'Nama isian']);
  await page.locator('.excalidraw-container').focus();
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(names).toEqual(['Laptop', 'HP', 'Tombol', 'Nama isian']);

  // Papan ketik: satu langkah ke bawah.
  await layers.getByRole('button', { name: 'Geser Tombol,' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(names).toEqual(['Laptop', 'HP', 'Nama isian', 'Tombol']);

  await row('Tombol').dblclick();
  await layers.getByRole('textbox', { name: 'Nama lapisan' }).fill('Tombol Masuk');
  await page.keyboard.press('Enter');
  await row('Tombol Masuk').click();
  await layers.getByRole('button', { name: 'Kunci Tombol Masuk' }).click();
  await row('Laptop').hover();
  await layers.getByRole('button', { name: 'Sembunyikan Laptop' }).click();
  // Nama bingkai digambar terpisah dari kanvas, jadi harus ikut hilang.
  await expect(page.locator('[id*="-frame-name-"]:visible')).toHaveCount(1);

  await expect(page.getByText('Tersimpan', { exact: true })).toBeVisible({ timeout: 30_000 });
  await page.reload();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  await expect(page.locator('[id*="-frame-name-"]:visible')).toHaveCount(1);
  await page.getByRole('button', { name: 'Lapisan', exact: true }).click();
  await layers.getByRole('button', { name: 'Isi HP', exact: true }).click();
  await expect.poll(names).toEqual(['Laptop', 'HP', 'Nama isian', 'Tombol Masuk']);
  await expect(layers.getByRole('button', { name: 'Buka kunci Tombol Masuk' })).toBeVisible();
  await layers.getByRole('button', { name: 'Tampilkan Laptop' }).click();
  await expect(page.locator('[id*="-frame-name-"]:visible')).toHaveCount(2);
});

test('Gaya: ukuran, warna, rata, dan warna proyek berlaku, bisa diurungkan, dan tersimpan', async ({
  page,
}) => {
  const a = await newUser('style');
  await signIn(page, a.email, a.password);
  await finishOnboarding(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Papan tulis/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  const panel = page.getByRole('complementary', { name: 'Rancang' });
  await panel.getByRole('button', { name: 'Komponen' }).click();
  for (const name of ['HP', 'Tombol']) {
    await panel.getByRole('button', { name, exact: true }).click();
    await page.waitForTimeout(700);
  }
  await panel.getByRole('button', { name: 'Gaya' }).click();
  const field = (name: string) => panel.getByRole('textbox', { name, exact: true });
  const set = async (name: string, value: string) => {
    await field(name).fill(value);
    await field(name).press('Enter');
  };
  await expect(field('Lebar')).toHaveValue('342');
  await set('Lebar', '200');
  await expect(field('Lebar')).toHaveValue('200');
  await panel.getByRole('button', { name: 'Tengah datar' }).click();
  await expect(field('Posisi X')).toHaveValue('95');
  await set('Sudut', '6');
  await set('Kode warna Isi', '2f9e44');
  await panel.getByRole('button', { name: 'Simpan warna ini ke proyek' }).click();

  // Satu isian = satu langkah urungkan.
  await set('Tinggi', '90');
  await expect(field('Tinggi')).toHaveValue('90');
  await page.locator('.excalidraw-container').focus();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(field('Tinggi')).toHaveValue('48');
  await expect(field('Lebar')).toHaveValue('200');

  await expect(page.getByText('Tersimpan', { exact: true })).toBeVisible({ timeout: 30_000 });
  await page.reload();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Pakai warna 2F9E44' })).toBeVisible();
  await page.getByRole('button', { name: 'Lapisan', exact: true }).click();
  const layers = page.getByRole('complementary', { name: 'Lapisan' });
  await layers.getByRole('button', { name: 'Isi HP', exact: true }).click();
  await layers.getByRole('button', { name: 'Tombol', exact: true }).click();
  await expect(panel).toBeVisible();
  await expect(field('Lebar')).toHaveValue('200');
  await expect(field('Posisi X')).toHaveValue('95');
  await expect(field('Sudut')).toHaveValue('6');
  await expect(field('Kode warna Isi')).toHaveValue('2F9E44');
});

test('Efek: gradasi, bayangan, dan latar bingkai ikut bendanya, sekali urungkan, dan tidak diunggah', async ({
  page,
}) => {
  const a = await newUser('effects');
  await signIn(page, a.email, a.password);
  await finishOnboarding(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Papan tulis/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  const id = page.url().split('/').at(-1) ?? '';
  const panel = page.getByRole('complementary', { name: 'Rancang' });
  const press = (name: string) => panel.getByRole('button', { name, exact: true }).click();
  const field = (name: string) => panel.getByRole('textbox', { name, exact: true });
  await press('Komponen');
  for (const name of ['HP', 'Kartu']) {
    await panel.getByRole('button', { name, exact: true }).click();
    await page.waitForTimeout(700);
  }
  await press('Gaya');
  await press('Jadikan gradasi');
  await expect(field('Kode warna Isi')).toHaveValue('E3F0FA');
  await press('Tambah bayangan');
  await expect(field('Bayangan kabur')).toHaveValue('12');

  // Menggeser warna = satu langkah urungkan, dan warna terakhir yang terpakai.
  await panel.getByLabel('Pilih warna Akhir', { exact: true }).evaluate(async (el) => {
    const input = el as HTMLInputElement;
    // Lewat setter aslinya, supaya React melihatnya sebagai ketikan.
    const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    for (const red of ['10', '40', '70', 'a0']) {
      native?.set?.call(input, `#${red}40a0`);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((done) => setTimeout(done, 30));
    }
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(field('Kode warna Akhir')).toHaveValue('A040A0');
  await page.locator('.excalidraw-container').focus();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(field('Kode warna Akhir')).toHaveValue('8EC5E8');

  await page.getByRole('button', { name: 'Lapisan', exact: true }).click();
  const layers = page.getByRole('complementary', { name: 'Lapisan' });
  // Gambar efeknya bukan lapisan sendiri.
  await expect(layers.getByRole('listitem')).toHaveCount(2);
  await layers.getByRole('button', { name: 'HP', exact: true }).click();
  if (!(await panel.isVisible())) await page.getByRole('button', { name: 'Rancang' }).click();
  await expect(field('Tinggi')).toHaveValue('844');
  await press('Pakai warna E9ECEF');
  await expect(field('Kode warna Isi')).toHaveValue('E9ECEF');

  interface Saved {
    id: string;
    x: number;
    width: number;
    isDeleted?: boolean;
    frameId?: string | null;
    customData?: { lbFxOf?: string; lbFxMargin?: number };
  }
  const effects = async () => {
    const row = await a.client.from('whiteboards').select('scene_path').eq('id', id).maybeSingle();
    if (!row.data?.scene_path) return null;
    const file = await a.client.storage.from('whiteboard-files').download(row.data.scene_path);
    if (file.error) return null;
    const { elements } = JSON.parse(await file.data.text()) as { elements: Saved[] };
    return elements.flatMap((e) => {
      const host = elements.find((h) => h.id === e.customData?.lbFxOf);
      if (e.isDeleted || !host) return [];
      return [{ offset: e.x - host.x + (e.customData?.lbFxMargin ?? 0), framed: !!e.frameId }];
    });
  };
  await expect.poll(effects, { timeout: 45_000 }).toEqual([
    { offset: 0, framed: true },
    { offset: 0, framed: true },
  ]);
  const files = await a.client.from('whiteboard_files').select('id').eq('whiteboard_id', id);
  expect(files.data).toEqual([]);

  await page.reload();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  await page.getByRole('button', { name: 'Lapisan', exact: true }).click();
  await layers.getByRole('button', { name: 'Isi HP', exact: true }).click();
  await layers.getByRole('button', { name: 'Judul kartu', exact: true }).click();
  await expect(field('Kode warna Akhir')).toHaveValue('8EC5E8');
});

test('Komponen saya: disimpan dari satu papan, dipakai di papan lain, ganti nama, hapus, dan urungkan', async ({
  page,
}) => {
  const a = await newUser('saved');
  await signIn(page, a.email, a.password);
  await finishOnboarding(page);
  const panel = page.getByRole('complementary', { name: 'Rancang' });
  const press = (name: string) => panel.getByRole('button', { name, exact: true }).click();
  const layers = page.getByRole('complementary', { name: 'Lapisan' });
  const newBoard = async () => {
    await page.goto('/workspace');
    await page.getByRole('button', { name: 'Tambah', exact: true }).click();
    await page.getByRole('menuitem', { name: /^Papan tulis/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
    await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  };

  await newBoard();
  // Kisi dan garis bantu bergantian: keduanya menarik benda ke tempat yang berbeda.
  await expect(panel.getByRole('switch', { name: 'Garis bantu' })).toBeChecked();
  await panel.getByRole('switch', { name: 'Kisi' }).click();
  await expect(panel.getByRole('switch', { name: 'Garis bantu' })).not.toBeChecked();
  await panel.getByRole('switch', { name: 'Garis bantu' }).click();
  await expect(panel.getByRole('switch', { name: 'Kisi' })).not.toBeChecked();

  await press('Komponen');
  await expect(panel.getByRole('button', { name: 'Simpan pilihan' })).toBeDisabled();
  await press('HP');
  await page.waitForTimeout(700);
  await press('Menu bawah');
  await press('Simpan pilihan');
  await panel.getByLabel('Nama komponen').fill('Menu toko');
  await press('Simpan');
  await expect(panel.getByRole('button', { name: 'Menu Menu toko' })).toBeVisible();

  await newBoard();
  const id = page.url().split('/').at(-1) ?? '';
  await press('Komponen');
  for (const name of ['HP', 'Menu toko', 'Lonceng']) {
    await press(name);
    await page.waitForTimeout(700);
  }
  await page.getByRole('button', { name: 'Lapisan', exact: true }).click();
  // Bingkainya terbuka sendiri, karena yang dipilih ada di dalamnya.
  await expect(layers.getByRole('button', { name: 'Menu toko', exact: true })).toBeVisible();
  await expect(layers.getByRole('button', { name: 'Lonceng', exact: true })).toBeVisible();

  interface Saved {
    type: string;
    y: number;
    height: number;
    frameId: string | null;
  }
  // Menu bawah kembali menempel di tepi bawah bingkai, dan ikut tersimpan di dalamnya.
  await expect
    .poll(
      async () => {
        const row = await a.client.from('whiteboards').select('scene_path').eq('id', id).single();
        const path = row.data?.scene_path;
        const file = path ? await a.client.storage.from('whiteboard-files').download(path) : null;
        if (!file?.data) return null;
        const { elements } = JSON.parse(await file.data.text()) as { elements: Saved[] };
        const frame = elements.find((e) => e.type === 'frame');
        if (!frame) return null;
        const inside = elements.filter((e) => e.frameId !== null);
        const bottom = Math.max(...inside.map((e) => e.y + e.height));
        return Math.round(frame.y + frame.height - bottom);
      },
      { timeout: 45_000 },
    )
    .toBe(0);

  if (!(await panel.isVisible())) await page.getByRole('button', { name: 'Rancang' }).click();
  await press('Komponen');
  await press('Menu Menu toko');
  await page.getByRole('menuitem', { name: 'Ganti nama' }).click();
  await expect(panel.getByLabel('Nama komponen')).toBeFocused();
  await expect(page.getByRole('menu')).toBeHidden();
  await panel.getByLabel('Nama komponen').fill('Menu lama');
  await press('Simpan');
  await expect(panel.getByLabel('Nama komponen')).toBeHidden();
  await press('Menu Menu lama');
  await page.getByRole('menuitem', { name: 'Hapus' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Hapus', exact: true }).click();
  await expect(panel.getByRole('button', { name: 'Menu Menu lama' })).toBeHidden();
  await page.getByText('"Menu lama" dihapus').locator('..').getByRole('button').click();
  await expect(panel.getByRole('button', { name: 'Menu Menu lama' })).toBeVisible();
  await expect
    .poll(async () => (await a.client.from('design_components').select('name, deleted_at')).data)
    .toEqual([{ name: 'Menu lama', deleted_at: null }]);
});

test('Susun otomatis: isi bingkai berbaris, ditarik untuk mengubah urutan, dan bisa diurungkan', async ({
  page,
}) => {
  const a = await newUser('arrange');
  await signIn(page, a.email, a.password);
  await finishOnboarding(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Papan tulis/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  const id = page.url().split('/').at(-1) ?? '';
  const panel = page.getByRole('complementary', { name: 'Rancang' });
  const press = (name: string) => panel.getByRole('button', { name, exact: true }).click();
  await press('Komponen');
  for (const name of ['HP', 'Isian', 'Kartu', 'Tombol']) {
    await press(name);
    await page.waitForTimeout(500);
  }
  await press('Gaya');
  // Satu benda tunggal tidak punya isi untuk disusun.
  const arrange = panel.getByRole('switch', { name: 'Susun otomatis' });
  await expect(panel.getByRole('textbox', { name: 'Posisi X' })).toBeVisible();
  await expect(arrange).toBeHidden();

  await page.getByRole('button', { name: 'Lapisan', exact: true }).click();
  const layers = page.getByRole('complementary', { name: 'Lapisan' });
  await layers.getByRole('button', { name: 'HP', exact: true }).click();
  if (!(await panel.isVisible())) await page.getByRole('button', { name: 'Rancang' }).click();
  await arrange.click();
  await panel.getByRole('textbox', { name: 'Jarak antarbenda' }).fill('24');
  await page.keyboard.press('Enter');

  interface Saved {
    id: string;
    type: string;
    text?: string;
    x: number;
    y: number;
    width: number;
    height: number;
    isDeleted?: boolean;
    frameId?: string | null;
    containerId?: string | null;
    groupIds: string[];
  }
  /** Isi bingkai dari atas ke bawah: tulisannya, dan jarak ke tepi atas bingkai. */
  const rows = async () => {
    const row = await a.client.from('whiteboards').select('scene_path').eq('id', id).maybeSingle();
    if (!row.data?.scene_path) return null;
    const file = await a.client.storage.from('whiteboard-files').download(row.data.scene_path);
    if (file.error) return null;
    const { elements } = JSON.parse(await file.data.text()) as { elements: Saved[] };
    const live = elements.filter((e) => !e.isDeleted);
    const frame = live.find((e) => e.type === 'frame');
    if (!frame) return null;
    const items = new Map<string, { top: number; name: string }>();
    for (const e of live.filter((el) => el.frameId === frame.id)) {
      const key = e.groupIds.at(-1) ?? e.containerId ?? e.id;
      const old = items.get(key);
      items.set(key, {
        top: Math.min(old?.top ?? Infinity, e.containerId ? Infinity : Math.round(e.y - frame.y)),
        name: old?.name || (e.text ?? ''),
      });
    }
    return [...items.values()].sort((p, q) => p.top - q.top).map((i) => `${i.name} ${i.top}`);
  };
  const tidy = ['Nama isian 24', 'Judul kartu 124', 'Tombol 276'];
  await expect.poll(rows, { timeout: 45_000 }).toEqual(tidy);

  // Seluruh bingkai terlihat; letak bendanya di layar dihitung dari nama bingkai di pojoknya.
  const canvas = page.locator('.excalidraw-container');
  await canvas.focus();
  await page.keyboard.press('Shift+1');
  await page.waitForTimeout(900);
  const label = await canvas.getByText('HP', { exact: true }).boundingBox();
  const zoom = Number.parseInt((await canvas.getByText(/^\d+%$/).textContent()) ?? '', 10) / 100;
  if (!label || !zoom) throw new Error('kanvas belum siap');
  const at = (x: number, y: number) => ({
    x: label.x + x * zoom,
    y: label.y + label.height + 5 + y * zoom,
  });
  const empty = at(-80, 400);
  await page.mouse.click(empty.x, empty.y);
  await expect(panel.getByText('Belum ada yang dipilih')).toBeVisible();
  const from = at(40, 24 + 52);
  const to = at(40, 300);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y + 12, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  await expect(panel.getByText('Letaknya mengikuti Susun otomatis')).toBeVisible();
  await expect(panel.getByRole('textbox', { name: 'Posisi X' })).toBeHidden();
  await expect
    .poll(rows, { timeout: 45_000 })
    .toEqual(['Judul kartu 24', 'Tombol 176', 'Nama isian 248']);

  await canvas.focus();
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(rows, { timeout: 45_000 }).toEqual(tidy);

  // Setelah dimuat ulang susunannya masih menyala: yang dihapus menutup celahnya.
  await page.reload();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  if (!(await layers.isVisible()))
    await page.getByRole('button', { name: 'Lapisan', exact: true }).click();
  if (!(await layers.getByRole('button', { name: 'Judul kartu', exact: true }).isVisible()))
    await layers.getByRole('button', { name: 'Isi HP', exact: true }).click();
  await layers.getByRole('button', { name: 'Judul kartu', exact: true }).click();
  await canvas.focus();
  await page.keyboard.press('Delete');
  await expect.poll(rows, { timeout: 45_000 }).toEqual(['Nama isian 24', 'Tombol 124']);
});

test('Prototipe: titik biru ditarik ke bingkai lain, dicoba, dan tersimpan', async ({ page }) => {
  const a = await newUser('prototype');
  await signIn(page, a.email, a.password);
  await finishOnboarding(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Papan tulis/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  const panel = page.getByRole('complementary', { name: 'Rancang' });
  const press = (name: string) => panel.getByRole('button', { name, exact: true }).click();
  await press('Prototipe');
  await expect(panel.getByText('Prototipe butuh halaman')).toBeVisible();
  await press('Komponen');
  for (const name of ['HP', 'Tombol']) {
    await press(name);
    await page.waitForTimeout(500);
  }
  await page.keyboard.press('Escape');
  await press('HP');
  await page.waitForTimeout(500);
  await press('Kartu');
  await press('Prototipe');

  const canvas = page.locator('.excalidraw-container');
  await canvas.focus();
  await page.keyboard.press('Shift+1');
  await page.waitForTimeout(900);
  const zoom = Number.parseInt((await canvas.getByText(/^\d+%$/).textContent()) ?? '', 10) / 100;
  /** Titik di dalam bingkai, dihitung dari namanya di pojok kiri atas. */
  const inside = async (name: string, x: number, y: number) => {
    const label = await canvas.getByText(name, { exact: true }).boundingBox();
    if (!label || !zoom) throw new Error('kanvas belum siap');
    return { x: label.x + x * zoom, y: label.y + label.height + 5 + y * zoom };
  };
  const button = await inside('HP', 60, 44);
  await page.mouse.click(button.x, button.y);
  await expect(panel.getByLabel('Saat diketuk')).toHaveValue('none');
  const target = await inside('HP 2', 200, 500);
  // Sebelum pilihannya pindah, titiknya masih milik Kartu di bingkai kedua.
  const handle = page.getByRole('button', { name: 'Tarik ke bingkai tujuan' });
  const secondPage = (await inside('HP 2', 0, 0)).x;
  await expect.poll(async () => (await handle.boundingBox())?.x).toBeLessThan(secondPage);
  const dot = await handle.boundingBox();
  if (!dot) throw new Error('titik sambungan tidak ada');
  await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: 8 });
  await page.mouse.up();
  await expect(panel.getByLabel('Halaman tujuan').locator('option:checked')).toHaveText('HP 2');
  await panel.getByLabel('Gerakan').selectOption({ label: 'Geser ke kiri' });

  // Bingkainya sendiri juga bisa diketuk: seluruh halaman kedua kembali ke halaman pertama.
  const label = await canvas.getByText('HP 2', { exact: true }).boundingBox();
  if (!label) throw new Error('nama bingkai tidak ada');
  await page.mouse.click(label.x + 4, label.y + label.height / 2);
  await expect(panel.getByLabel('Saat diketuk')).toHaveValue('none');
  await panel.getByLabel('Saat diketuk').selectOption({ label: 'Kembali ke sebelumnya' });
  await expect(page.locator('[data-prototype-link]')).toHaveCount(1);

  // Sekali urungkan melepas sambungan terakhir saja, lalu diulangi lagi.
  await canvas.focus();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(panel.getByLabel('Saat diketuk')).toHaveValue('none');
  await expect(page.locator('[data-prototype-link]')).toHaveCount(1);
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect(panel.getByLabel('Saat diketuk')).toHaveValue('back');

  await expect(page.getByText('Tersimpan', { exact: true })).toBeVisible({ timeout: 45_000 });
  await page.reload();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  await page.getByRole('button', { name: 'Coba prototipe' }).first().click();
  const player = page.getByRole('dialog');
  await expect(player.getByRole('heading', { name: 'HP', exact: true })).toBeVisible();
  await expect(player.getByRole('img', { name: 'HP', exact: true })).toBeVisible();
  const restart = player.getByRole('button', { name: 'Ulang dari awal' });
  await expect(restart).toBeDisabled();
  await player.getByRole('button', { name: 'Tombol: buka HP 2' }).click();
  await expect(player.getByRole('heading', { name: 'HP 2' })).toBeVisible();
  await player.getByRole('button', { name: /Kembali ke sebelumnya/ }).click();
  await expect(player.getByRole('heading', { name: 'HP', exact: true })).toBeVisible();
  await expect(restart).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(player).toBeHidden();
});

test('Komponen induk: salinannya ikut berubah, yang dibuat berbeda tetap, dan bisa dilepas', async ({
  page,
}) => {
  const a = await newUser('copies');
  await signIn(page, a.email, a.password);
  await finishOnboarding(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Papan tulis/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  const panel = page.getByRole('complementary', { name: 'Rancang' });
  const layers = page.getByRole('complementary', { name: 'Lapisan' });
  const press = (name: string) => panel.getByRole('button', { name, exact: true }).click();
  const size = (name: string) => panel.getByRole('textbox', { name, exact: true });
  const row = (name: string) => layers.getByRole('button', { name, exact: true });
  await press('Komponen');
  for (const name of ['HP', 'Kartu']) {
    await press(name);
    await page.waitForTimeout(500);
  }
  await press('Gaya');
  const main = panel.getByRole('switch', { name: 'Komponen induk' });
  await main.click();
  await expect(main).toBeChecked();
  for (let i = 0; i < 2; i += 1) {
    await press('Tambah salinan');
    await expect(panel.getByText('Salinan komponen')).toBeVisible();
    await press('Lihat induk');
    await expect(main).toBeChecked();
  }
  await expect(panel.getByText('2 salinan ikut berubah')).toBeVisible();

  // Tinggi induk diganti: semua salinan ikut, dan sekali urungkan mengembalikan semuanya.
  await size('Tinggi').fill('90');
  await size('Tinggi').press('Enter');
  await page.getByRole('button', { name: 'Lapisan', exact: true }).click();
  const copies = row('Judul kartu, salinan komponen');
  await expect(copies).toHaveCount(2);
  await copies.first().click();
  await expect(size('Tinggi')).toHaveValue('90');
  const canvas = page.locator('.excalidraw-container');
  await canvas.focus();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(size('Tinggi')).toHaveValue('128');
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect(size('Tinggi')).toHaveValue('90');

  // Yang dibuat berbeda di satu salinan tidak ditimpa induknya, sampai disamakan lagi.
  await size('Lebar').fill('300');
  await size('Lebar').press('Enter');
  await expect(panel.getByRole('button', { name: 'Samakan dengan induk' })).toBeVisible();
  await row('Judul kartu, komponen induk').click();
  await size('Lebar').fill('200');
  await size('Lebar').press('Enter');
  await copies.last().click();
  await expect(size('Lebar')).toHaveValue('200');
  await copies.first().click();
  await expect(size('Lebar')).toHaveValue('300');
  await press('Samakan dengan induk');
  await expect(size('Lebar')).toHaveValue('200');
  await press('Lepas');
  await expect(main).not.toBeChecked();
  await expect(copies).toHaveCount(1);

  // Diurungkan tanpa ada yang dipilih: lambangnya di Lapisan tetap ikut kembali.
  await canvas.focus();
  await page.keyboard.press('Escape');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(copies).toHaveCount(2);

  await expect(page.getByText('Tersimpan', { exact: true })).toBeVisible({ timeout: 45_000 });
  await page.reload();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  await page.getByRole('button', { name: 'Lapisan', exact: true }).click();
  await layers.getByRole('button', { name: 'Isi HP' }).click();
  await expect(copies).toHaveCount(2);
  await expect(row('Judul kartu, komponen induk')).toHaveCount(1);
});

test('Pena: menggambar bentuk, mengubah titiknya, lalu menggabungkannya; bisa diurungkan dan tersimpan', async ({
  page,
}) => {
  const a = await newUser('pen');
  await signIn(page, a.email, a.password);
  await finishOnboarding(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Papan tulis/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  await page.waitForTimeout(800);
  const panel = page.getByRole('complementary', { name: 'Rancang' });
  const size = (name: string) => panel.getByRole('textbox', { name, exact: true });
  const bar = page.getByRole('toolbar', { name: 'Pena' });
  const nodes = page.getByRole('button', { name: /^Titik \d+$/ });
  const canvas = page.locator('.excalidraw-container');
  const area = await canvas.boundingBox();
  if (!area) throw new Error('kanvas tidak terlihat');
  const at = (x: number, y: number) => [area.x + 200 + x, area.y + 200 + y] as const;

  // Tiga ketukan lalu titik pertama lagi = bentuk tertutup.
  await page.getByRole('button', { name: 'Pena', exact: true }).click();
  await expect(bar).toBeVisible();
  for (const [x, y] of [
    [0, 0],
    [120, 0],
    [120, 80],
    [0, 0],
  ] as const)
    await page.mouse.click(...at(x, y));
  await expect(bar).toBeHidden();
  await panel.getByRole('button', { name: 'Gaya', exact: true }).click();
  await expect(size('Lebar')).toHaveValue('120');
  await expect(size('Tinggi')).toHaveValue('80');

  // Ketuk dua kali membuka titiknya; menariknya mengubah bentuk, sekali urungkan mengembalikan.
  // Bentuk tanpa isi dikenali Excalidraw dari garisnya.
  await page.mouse.dblclick(...at(60, 0));
  await expect(nodes).toHaveCount(3);
  const drag = async () => {
    await page.mouse.move(...at(120, 80));
    await page.mouse.down();
    await page.mouse.move(...at(140, 110), { steps: 4 });
    await page.mouse.move(...at(160, 140), { steps: 4 });
    await page.mouse.up();
  };
  await drag();
  await page.getByRole('button', { name: 'Lengkungkan titik' }).click();
  await expect(page.getByRole('button', { name: 'Luruskan titik' })).toBeVisible();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(page.getByRole('button', { name: 'Lengkungkan titik' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bar).toBeHidden();
  await expect(size('Lebar')).toHaveValue('160');
  await expect(size('Tinggi')).toHaveValue('140');

  // Kotak di sebelahnya disatukan: tinggal satu benda, dan urungkan memisahkannya lagi.
  await canvas.focus();
  await page.keyboard.press('Escape');
  await page.keyboard.press('r');
  await page.mouse.move(...at(100, 20));
  await page.mouse.down();
  await page.mouse.move(...at(240, 60), { steps: 5 });
  await page.mouse.up();
  await page.keyboard.press('ControlOrMeta+a');
  await expect(panel.getByText('2 benda dipilih')).toBeVisible();
  await panel.getByRole('button', { name: 'Satukan' }).click();
  await expect(panel.getByText('2 benda dipilih')).toBeHidden();
  await expect(size('Lebar')).toHaveValue('240');
  await canvas.focus();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(panel.getByText('2 benda dipilih')).toBeVisible();
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect(panel.getByText('2 benda dipilih')).toBeHidden();

  await expect(page.getByText(/^Tersimpan/)).toBeVisible({ timeout: 20_000 });
  await page.reload();
  await expect(page.locator('.excalidraw canvas').first()).toBeVisible();
  await page.waitForTimeout(800);
  await canvas.focus();
  await page.keyboard.press('ControlOrMeta+a');
  await panel.getByRole('button', { name: 'Gaya', exact: true }).click();
  await expect(size('Lebar')).toHaveValue('240');
  await expect(panel.getByRole('button', { name: 'Ubah titik' })).toBeVisible();
});

test('Papan: yang digambar tepat sebelum halaman dimuat ulang atau ditutup tetap ada', async ({
  page,
  context,
}) => {
  const a = await newUser('reload');
  await signIn(page, a.email, a.password);
  await finishOnboarding(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Papan tulis/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  const canvas = page.locator('.excalidraw canvas').first();
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(800);
  const url = page.url();
  const area = await canvas.boundingBox();
  if (!area) throw new Error('kanvas tidak terlihat');
  const row = (n: number): [[number, number], [number, number]] => [
    [area.x + 300, area.y + 200 + n * 60],
    [area.x + 420, area.y + 240 + n * 60],
  ];
  /** Banyaknya benda menurut panel Lapisan. */
  const layers = async (target: Page) => {
    await expect(target.locator('.excalidraw canvas').first()).toBeVisible();
    await target.getByRole('button', { name: 'Lapisan', exact: true }).click();
    return target.getByRole('complementary', { name: 'Lapisan' }).getByRole('listitem');
  };

  /** Berhenti selagi perubahannya belum tersimpan di mana pun. */
  const drawUnsaved = async (n: number) => {
    await page.locator('.excalidraw-container').focus();
    await draw(page, 'r', ...row(n));
    await expect(page.getByText('Menyimpan…')).toBeVisible();
  };

  await drawUnsaved(0);
  await page.reload();
  await expect(await layers(page)).toHaveCount(1);

  await drawUnsaved(1);
  await page.close();
  const again = await context.newPage();
  await again.goto(url);
  await expect(await layers(again)).toHaveCount(2);
  await expect(again.getByText(/^Tersimpan$/)).toBeVisible({ timeout: 20_000 });
});
