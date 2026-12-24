import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  it('merender judul, deskripsi, dan tombol aksi', () => {
    render(
      <EmptyState
        title="Belum ada jadwal"
        description="Mulai dari kuliah atau kerja"
        action={{ label: 'Buat jadwal pertama' }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Belum ada jadwal' })).toBeInTheDocument();
    expect(screen.getByText('Mulai dari kuliah atau kerja')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buat jadwal pertama' })).toBeInTheDocument();
  });

  it('memanggil onClick saat tombol aksi diklik', async () => {
    const onClick = vi.fn();
    render(<EmptyState title="Kosong" action={{ label: 'Tambah', onClick }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Tambah' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('merender link jika aksi punya href', () => {
    render(<EmptyState title="Kosong" action={{ label: 'Ke beranda', href: '/' }} />);
    expect(screen.getByRole('link', { name: 'Ke beranda' })).toHaveAttribute('href', '/');
  });

  it('tidak merender tombol tanpa aksi', () => {
    render(<EmptyState title="Kosong" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('menampilkan daftar manfaat bila diberikan', () => {
    render(<EmptyState title="Kosong" highlights={['Satu', 'Dua']} />);
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Satu', 'Dua']);
  });
});
