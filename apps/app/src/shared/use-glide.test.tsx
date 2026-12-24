import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useGlide } from './use-glide';

// jsdom tidak menata letak, jadi ukurannya ditentukan di sini: tiap menu 40px, berjajar ke bawah.
beforeEach(() => {
  const row = (el: HTMLElement) => Number(el.dataset.row ?? 0);
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockReturnValue(8);
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return row(this) * 40;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(120);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40);
});
afterEach(() => vi.restoreAllMocks());

function Menu({ active }: { active: string | undefined }) {
  const ref = useGlide<HTMLDivElement>(active);
  return (
    <div ref={ref} data-testid="menu">
      {['a', 'b', 'c'].map((id, row) => (
        <span key={id} data-row={row} data-glide={id === active ? '' : undefined} />
      ))}
    </div>
  );
}

const place = (el: HTMLElement) =>
  ['x', 'y', 'w', 'h'].map((side) => el.style.getPropertyValue(`--glide-${side}`));

it('menulis letak pilihan aktif dan pindah bersamanya', () => {
  const { getByTestId, rerender } = render(<Menu active="b" />);
  const menu = getByTestId('menu');
  expect(place(menu)).toEqual(['8px', '40px', '120px', '40px']);
  rerender(<Menu active="c" />);
  expect(place(menu)).toEqual(['8px', '80px', '120px', '40px']);
});

it('sembunyi bila tidak ada yang aktif, tanpa kehilangan letak terakhirnya', () => {
  const { getByTestId, rerender } = render(<Menu active="b" />);
  const menu = getByTestId('menu');
  expect(menu).toHaveAttribute('data-glide-shown');
  rerender(<Menu active={undefined} />);
  expect(menu).not.toHaveAttribute('data-glide-shown');
  expect(place(menu)).toEqual(['8px', '40px', '120px', '40px']);
});

it('baru boleh meluncur setelah letak pertamanya tergambar', async () => {
  const { getByTestId } = render(<Menu active="a" />);
  expect(getByTestId('menu')).not.toHaveAttribute('data-glide-ready');
  await act(() => new Promise((done) => requestAnimationFrame(done)));
  expect(getByTestId('menu')).toHaveAttribute('data-glide-ready');
});
