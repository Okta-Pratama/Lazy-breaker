import { describe, expect, it } from 'vitest';
import en from './en.json';
import id from './id.json';

// Daftar (mis. poin manfaat di layar kosong) dibandingkan per butir: id & en harus sama panjang.
type Tree = { [key: string]: string | string[] | Tree };

function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.set(path, value);
    else if (Array.isArray(value)) value.forEach((item, i) => out.set(`${path}.${i}`, item));
    else for (const [k, v] of flatten(value, path)) out.set(k, v);
  }
  return out;
}

describe('kamus i18n', () => {
  const idKeys = flatten(id);
  const enKeys = flatten(en);

  it('en.json punya kunci yang persis sama dengan id.json', () => {
    expect([...enKeys.keys()].sort()).toEqual([...idKeys.keys()].sort());
  });

  it('tidak ada teks kosong', () => {
    const empty = [...idKeys, ...enKeys].filter(([, v]) => v.trim() === '').map(([k]) => k);
    expect(empty).toEqual([]);
  });
});
