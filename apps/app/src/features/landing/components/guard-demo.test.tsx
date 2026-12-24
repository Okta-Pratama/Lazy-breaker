import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GuardDemo } from './GuardDemo';

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const wait = (ms: number) => {
  act(() => void vi.advanceTimersByTime(ms));
};

describe('panel Lazy Guard yang bisa dicoba', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('memaksa: menunggu 30 detik sungguhan, mencentang, baru terbuka beserta bayarannya', () => {
    render(<GuardDemo />);
    expect(screen.getByRole('heading')).toHaveTextContent('Waktu Santai hari ini habis');

    press('Akses darurat');
    // Tombolnya hilang, jadi fokus keyboard tidak boleh ikut hilang.
    expect(screen.getByRole('heading')).toHaveFocus();
    fireEvent.click(screen.getByRole('checkbox'));
    wait(29_000);
    expect(screen.getByText(/Tombol aktif dalam 1 detik/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buka dengan akses darurat' })).toBeDisabled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    wait(1_000);
    // Pembaca layar diberi tahu sekali saat siap, bukan tiap detik.
    expect(screen.getByRole('status')).toHaveTextContent('Kalau memang darurat');
    press('Buka dengan akses darurat');
    expect(screen.getByRole('heading')).toHaveTextContent('Instagram terbuka 5 menit');
    expect(screen.getByText(/besok dipotong 10 menit/)).toBeInTheDocument();
  });

  it('berubah pikiran: fokus saja, lalu dapat Waktu Santai tanpa potongan', () => {
    render(<GuardDemo />);
    press('Akses darurat');
    wait(3_000);
    press('Fokus saja');
    expect(screen.getByRole('heading')).toHaveTextContent('Fokus 30 menit');
    wait(5_000);
    expect(screen.getByRole('heading')).toHaveTextContent('+10 menit Waktu Santai');
    press('Ulangi');
    expect(screen.getByRole('heading')).toHaveTextContent('Waktu Santai hari ini habis');
  });
});
