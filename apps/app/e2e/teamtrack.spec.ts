import type { Database } from '@lazy-breaker/db';
import { expect, test } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { finishOnboarding, signIn } from './support/app';
import { localSupabase } from './support/local-supabase';
import { newEmail, newPassword, serviceClient } from './support/test-data';

/**
 * Alur emas Fase 5C (11-fitur-tim §9): B (editor) menyalakan timer pada kartu ruang tim → A
 * (owner) melihat B "Sedang mengerjakan" dalam < 3 detik lewat Realtime → B menyelesaikan sesi →
 * laporan A cocok dengan sesi mentah di database. Ruang, kartu, dan keanggotaan disiapkan lewat
 * API dengan akun masing-masing (alur undangan sudah diuji di spaces.spec.ts).
 */
async function newUser(role: string) {
  const email = newEmail(role);
  const password = newPassword();
  const created = await serviceClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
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

test('Tracking tim: B menyalakan timer → A melihatnya langsung → laporan cocok dengan sesi mentah', async ({
  browser,
}) => {
  const a = await newUser('track-owner');
  const b = await newUser('track-editor');

  // Ruang tim A + board + kartu, lalu B bergabung sebagai Editor lewat undangan tautan.
  const space = must(
    await a.client
      .from('spaces')
      .insert({ user_id: a.id, kind: 'team', name: 'Tim Tracking' })
      .select('id')
      .single(),
  );
  const board = must(
    await a.client
      .from('boards')
      .insert({ user_id: a.id, space_id: space.id, title: 'Papan Tracking' })
      .select('id')
      .single(),
  );
  const column = must(
    await a.client
      .from('board_columns')
      .insert({ user_id: a.id, space_id: space.id, board_id: board.id, title: 'Akan', position: 1 })
      .select('id')
      .single(),
  );
  must(
    await a.client
      .from('cards')
      .insert({
        user_id: a.id,
        space_id: space.id,
        board_id: board.id,
        column_id: column.id,
        title: 'Logo',
      })
      .select('id')
      .single(),
  );
  const [invite] = must(
    await a.client.rpc('create_space_invite', { p_space: space.id, p_role: 'editor' }),
  );
  if (!invite) throw new Error('undangan tidak dibuat');
  must(await b.client.rpc('accept_space_invite', { p_token: invite.token }));

  const ctxA = await browser.newContext();
  const ctxB = await browser.newContext();
  const pageA = await ctxA.newPage();
  const pageB = await ctxB.newPage();

  // A membuka tab Anggota; B membuka board ruang tim.
  await signIn(pageA, a.email, a.password);
  await finishOnboarding(pageA);
  await signIn(pageB, b.email, b.password);
  await finishOnboarding(pageB);

  // Nama tampilan bawaan = bagian depan email.
  const bName = b.email.split('@')[0] ?? '';
  await pageA.goto(`/spaces/${space.id}?view=people`);
  const memberB = pageA
    .getByRole('region', { name: 'Anggota' })
    .getByRole('listitem')
    .filter({ hasText: bName });
  // "Online" hanya bisa berasal dari Realtime: dari sync saja statusnya belum diketahui.
  await expect(memberB).toContainText('Online');

  await pageB.goto(`/focus/boards/${board.id}`);
  await pageB.getByRole('button', { name: 'Mulai fokus: Logo' }).click();
  await pageB.getByRole('button', { name: 'Mulai', exact: true }).click();
  await expect(pageB.getByRole('region', { name: 'Sedang dikerjakan Logo' })).toBeVisible();

  // Target blueprint: status langsung muncul < 3 detik.
  await expect(memberB).toContainText('Mengerjakan Logo', { timeout: 3_000 });

  // B menyelesaikan sesi; tunggu sampai tersimpan di server.
  await pageB
    .getByRole('region', { name: 'Sedang dikerjakan Logo' })
    .getByRole('button', { name: 'Selesai' })
    .click();
  await pageB.getByRole('button', { name: 'Simpan', exact: true }).click();
  const service = serviceClient();
  await expect
    .poll(
      async () =>
        (
          await service
            .from('activity_sessions')
            .select('id, ended_at')
            .eq('user_id', b.id)
            .eq('space_id', space.id)
            .not('ended_at', 'is', null)
        ).data?.length,
      { timeout: 45_000 },
    )
    .toBe(1);

  // Sesi nyata hanya beberapa detik; jadikan 25 menit (+ 5 menit idle dibuang) di database agar
  // angka laporan bermakna, lalu bandingkan laporan A dengan baris mentahnya.
  const raw = must(
    await service
      .from('activity_sessions')
      .select('id, ended_at')
      .eq('user_id', b.id)
      .eq('space_id', space.id)
      .single(),
  );
  const ended = new Date(raw.ended_at as string);
  must(
    await service
      .from('activity_sessions')
      .update({
        started_at: new Date(ended.getTime() - 30 * 60_000).toISOString(),
        idle_seconds: 300,
        active_seconds: 1500,
      })
      .eq('id', raw.id)
      .select('id'),
  );
  // Setelah timer mati, B tetap online (aplikasi terbuka) tetapi tidak "mengerjakan".
  await expect(memberB).toContainText('Online');
  await expect(memberB).not.toContainText('Mengerjakan');

  await pageA.getByRole('link', { name: 'Laporan lengkap' }).click();
  await expect(
    pageA.getByRole('heading', { level: 1, name: 'Laporan Tim Tracking' }),
  ).toBeVisible();
  const report = pageA.getByRole('region', { name: 'Laporan jam' });
  await expect(async () => {
    await pageA.reload();
    await expect(report.getByRole('listitem').filter({ hasText: bName })).toContainText(
      /1 catatan, 5\smnt jeda tidak dihitung\s*25\smnt/,
      { timeout: 5_000 },
    );
  }).toPass({ timeout: 45_000 });

  await ctxA.close();
  await ctxB.close();
});
