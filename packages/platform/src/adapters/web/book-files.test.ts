// @vitest-environment node
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createWebBookFiles } from './book-files';

let n = 0;
const fresh = () => createWebBookFiles(`lb-files-test-${String(++n)}`);
const pdf = (text: string) => new Blob([text], { type: 'application/pdf' });

describe('cache file buku (IndexedDB)', () => {
  it('put → get mengembalikan blob, ukuran, dan waktu simpan', async () => {
    const files = fresh();
    await files.put('buku-1', pdf('isi buku'), 1000);
    const cached = await files.get('buku-1');
    expect(cached?.size).toBe(8);
    expect(cached?.cachedAt).toBe(1000);
    expect(cached?.blob.type).toBe('application/pdf');
    expect(await cached?.blob.text()).toBe('isi buku');
  });

  it('buku yang belum di-cache → null', async () => {
    expect(await fresh().get('tidak-ada')).toBeNull();
  });

  it('remove menghapus satu buku saja', async () => {
    const files = fresh();
    await files.put('a', pdf('aaa'), 1);
    await files.put('b', pdf('bb'), 1);
    await files.remove('a');
    expect(await files.keys()).toEqual(['b']);
  });

  it('size menjumlahkan semua file; put ulang menimpa, bukan menambah', async () => {
    const files = fresh();
    await files.put('a', pdf('aaa'), 1);
    await files.put('b', pdf('bb'), 1);
    await files.put('a', pdf('a'), 2);
    expect(await files.size()).toBe(3);
  });

  it('clear mengosongkan cache (saat keluar akun)', async () => {
    const files = fresh();
    await files.put('a', pdf('aaa'), 1);
    await files.clear();
    expect(await files.keys()).toEqual([]);
    expect(await files.size()).toBe(0);
  });
});
