import { describe, expect, it } from 'vitest';
import { fileSize, linkFrom } from './attachments';

describe('lampiran tugas', () => {
  it('tautan boleh ditempel tanpa https, dan hanya alamat web yang diterima', () => {
    expect(linkFrom(' www.canva.com/logo ')).toEqual({
      name: 'canva.com',
      url: 'https://www.canva.com/logo',
    });
    expect(linkFrom('http://contoh.id')?.url).toBe('http://contoh.id/');
    for (const bad of ['', 'logo galon', 'logo', 'javascript:alert(1)', 'ftp://contoh.id']) {
      expect(linkFrom(bad)).toBeNull();
    }
  });
  it('ukuran berkas dibulatkan', () => {
    expect(fileSize(120)).toBe('1 KB');
    expect(fileSize(2_621_440)).toBe('2,5 MB');
  });
});
