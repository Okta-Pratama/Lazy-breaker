import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button, ButtonCap } from './button';

describe('ButtonCap', () => {
  it('tidak ikut dibaca sebagai nama tombol', () => {
    render(
      <Button>
        Simpan
        <ButtonCap>
          <svg>
            <title>panah</title>
          </svg>
        </ButtonCap>
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Simpan' })).toBeInTheDocument();
  });

  it('dipakai juga di tombol yang berupa tautan', () => {
    render(
      <Button asChild variant="outline">
        <a href="#unduh">
          Unduh
          <ButtonCap move="down">
            <svg />
          </ButtonCap>
        </a>
      </Button>,
    );
    expect(screen.getByRole('link', { name: 'Unduh' })).toHaveAttribute('href', '#unduh');
  });

  it('ikon yang berganti digambar dua kali, yang berputar sekali', () => {
    const { container, rerender } = render(
      <ButtonCap move="forward">
        <svg />
      </ButtonCap>,
    );
    expect(container.querySelectorAll('svg')).toHaveLength(2);
    rerender(
      <ButtonCap move="turn">
        <svg />
      </ButtonCap>,
    );
    expect(container.querySelectorAll('svg')).toHaveLength(1);
  });
});
