import { describe, expect, it, vi } from 'vitest';
import { fitTextToFont } from './fit-text-to-font';

type El = { id: string; type: string; width: number; height: number; isDeleted?: boolean };

function fontSet(families: string[]) {
  const load = vi.fn(() => Promise.resolve());
  const faces = families.map((family) => ({ family, load }));
  return { set: faces as unknown as FontFaceSet, load };
}

const title: El = { id: 't', type: 'text', width: 100, height: 45 };
const box: El = { id: 'b', type: 'rectangle', width: 300, height: 200 };

describe('fitTextToFont', () => {
  it('memuat Excalifont lalu menerapkan ukuran teks yang berubah', async () => {
    const { set, load } = fontSet(['"Excalifont"', 'Nunito']);
    const apply = vi.fn();
    const changed = await fitTextToFont(
      () => [title, box],
      (els) => els.map((e) => (e.type === 'text' ? { ...e, width: 140 } : e)),
      apply,
      set,
    );
    expect(load).toHaveBeenCalled();
    expect(changed).toBe(true);
    expect(apply).toHaveBeenCalledWith([{ ...title, width: 140 }, box], new Set(['t']));
  });

  it('tidak mengubah papan bila ukuran teks sudah benar', async () => {
    const { set } = fontSet(['Excalifont']);
    const apply = vi.fn();
    const changed = await fitTextToFont(
      () => [title, box],
      (els) => [...els],
      apply,
      set,
    );
    expect(changed).toBe(false);
    expect(apply).not.toHaveBeenCalled();
  });

  it('dilewati di lingkungan tanpa document.fonts', async () => {
    const remeasure = vi.fn((els: readonly El[]) => [...els]);
    const changed = await fitTextToFont(() => [title], remeasure, vi.fn(), undefined);
    expect(changed).toBe(false);
    expect(remeasure).not.toHaveBeenCalled();
  });

  it('dilewati bila papan tidak berisi teks', async () => {
    const { set } = fontSet(['Excalifont']);
    const remeasure = vi.fn((els: readonly El[]) => [...els]);
    await fitTextToFont(() => [box], remeasure, vi.fn(), set);
    expect(remeasure).not.toHaveBeenCalled();
  });
});
