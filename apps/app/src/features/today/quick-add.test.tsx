import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { renderApp } from '@/test/render-app';

it('tombol cepat "Tugas": tertulis untuk hari ini tanpa pindah halaman, dan bisa diurungkan', async () => {
  const user = userEvent.setup();
  const { db, router } = await renderApp('/');
  await user.click(await screen.findByRole('button', { name: 'Tugas baru' }));
  const sheet = await screen.findByRole('dialog', { name: 'Tugas baru' });
  await user.type(within(sheet).getByRole('textbox'), 'Bayar listrik{Enter}');

  const tasks = await screen.findByRole('region', { name: 'Tugas' });
  expect(await within(tasks).findByText('Bayar listrik')).toBeInTheDocument();
  expect(router.state.location.pathname).toBe('/');
  const live = async () => (await db.rows('cards').toArray()).filter((c) => c.deleted_at === null);
  expect((await live())[0]?.due_at).not.toBeNull();

  await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
  await waitFor(async () => expect(await live()).toHaveLength(0));
});
