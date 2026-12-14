import { newId } from '@lazy-breaker/core';
import { createRepository } from '@lazy-breaker/db';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { androidPlatformWith, FakeGuard } from '@/test/fake-guard';
import { renderApp, TEST_USER } from '@/test/render-app';
import { useGuardUi } from './lib/ui-store';

describe('GuardSync', () => {
  it('di Android: menulis ledger hari ini dan mengirim konfigurasi ke native', async () => {
    const guard = new FakeGuard();
    const { db } = await renderApp('/', { platform: androidPlatformWith(guard) });
    await waitFor(() => expect(guard.applied.length).toBeGreaterThan(0), { timeout: 6000 });
    const config = guard.applied[0] as { version: number; alwaysAllowed: string[] };
    expect(config.version).toBe(1);
    expect(config.alwaysAllowed).toContain('com.google.android.dialer');
    const rows = await db.rows('quota_ledger').toArray();
    expect(rows.some((r) => r.reason === 'base')).toBe(true);
    expect(rows.every((r) => r.user_id === TEST_USER)).toBe(true);
  });

  it('navigasi dari layar blokir native membuka rute aplikasi', async () => {
    const guard = new FakeGuard();
    const { router } = await renderApp('/', { platform: androidPlatformWith(guard) });
    await waitFor(() => expect(guard.applied.length).toBeGreaterThan(0), { timeout: 6000 });
    guard.navigate('/guard');
    await waitFor(() => expect(router.state.location.pathname).toBe('/guard'));
  });

  it('"Lanjutkan sesi?" memulai lagi sesi jenis yang sama', async () => {
    const guard = new FakeGuard();
    const { db } = await renderApp('/', { platform: androidPlatformWith(guard) });
    const type = await createRepository(db, 'activity_types', {
      now: Date.now,
      newId,
      userId: () => TEST_USER,
    }).create({
      slug: 'ngoding',
      name: 'Ngoding',
      icon: 'code',
      color: '#7C3AED',
      is_productive: true,
      weight: 1,
      position: 1,
    });
    useGuardUi.getState().setInterrupted({
      activityTypeId: type.id,
      activityName: type.name,
      appName: 'Mobile Legends',
      at: '2026-12-14T07:00:00.000Z',
    });
    expect(await screen.findByText('Sesi dihentikan')).toBeInTheDocument();
    expect(
      screen.getByText(
        new RegExp(`Sesi ${type.name} berakhir pukul .* karena Mobile Legends dibuka`),
      ),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Lanjutkan sesi' }));
    expect(useGuardUi.getState().interrupted).toBeNull();
    await waitFor(async () => {
      const running = await db
        .rows('activity_sessions')
        .filter((r) => r.ended_at === null)
        .first();
      expect(running?.activity_type_id).toBe(type.id);
    });
  });
});
