import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './confirm-dialog';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from './sheet';

function WithSheet({ removeOpener = false, focusInside = false }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {open && removeOpener ? null : (
        <button type="button" onClick={() => setOpen(true)}>
          Buka lembar
        </button>
      )}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetTitle>Isi</SheetTitle>
          <SheetDescription>Keterangan</SheetDescription>
          {focusInside ? (
            <input aria-label="Cari" autoFocus />
          ) : (
            <button type="button">Di dalam</button>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function WithDialog() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Hapus
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Hapus catatan?"
        description="Tidak bisa dibatalkan."
        confirmLabel="Ya, hapus"
        cancelLabel="Batal"
        onConfirm={() => undefined}
      />
    </>
  );
}

describe('fokus sesudah ditutup', () => {
  // jsdom tidak punya matchMedia.
  beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: false })));

  it('lembar yang dibuka lewat keadaan mengembalikan fokus ke pembukanya', async () => {
    render(<WithSheet />);
    const opener = screen.getByRole('button', { name: 'Buka lembar' });
    await userEvent.click(opener);
    expect(await screen.findByRole('dialog')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('juga bila isian di dalamnya langsung terpilih', async () => {
    render(<WithSheet focusInside />);
    const opener = screen.getByRole('button', { name: 'Buka lembar' });
    await userEvent.click(opener);
    expect(await screen.findByRole('textbox', { name: 'Cari' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('kotak pertanyaan juga', async () => {
    render(<WithDialog />);
    const opener = screen.getByRole('button', { name: 'Hapus' });
    await userEvent.click(opener);
    await userEvent.click(await screen.findByRole('button', { name: 'Batal' }));
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('pembuka yang sudah tidak ada tidak membuat galat', async () => {
    render(<WithSheet removeOpener />);
    await userEvent.click(screen.getByRole('button', { name: 'Buka lembar' }));
    expect(await screen.findByRole('dialog')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
