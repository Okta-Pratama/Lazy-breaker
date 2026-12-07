import { describe, expect, it } from 'vitest';
import { extractMentions, findMentionQuery, insertMention } from './mentions';

const members = [
  { userId: 'u-budi', name: 'Budi' },
  { userId: 'u-budi-s', name: 'Budi Santoso' },
  { userId: 'u-sari', name: 'Sari' },
];

describe('extractMentions', () => {
  it('mengambil anggota yang disebut dengan @nama', () => {
    expect(extractMentions('Tolong cek @Sari ya', members)).toEqual(['u-sari']);
  });

  it('memilih nama terpanjang yang cocok (nama berspasi)', () => {
    expect(extractMentions('@Budi Santoso sudah?', members)).toEqual(['u-budi-s']);
    expect(extractMentions('@Budi sudah?', members)).toEqual(['u-budi']);
  });

  it('tidak peka huruf besar/kecil dan tidak menggandakan', () => {
    expect(extractMentions('@sari @SARI, @Sari.', members)).toEqual(['u-sari']);
  });

  it('nama harus berakhir di batas kata', () => {
    expect(extractMentions('@Sarinah datang', members)).toEqual([]);
  });

  it('@ di tengah kata (email) bukan sebutan', () => {
    expect(extractMentions('kirim ke budi@Sari.com', members)).toEqual([]);
  });

  it('urutan mengikuti kemunculan di teks', () => {
    expect(extractMentions('@Sari lalu @Budi', members)).toEqual(['u-sari', 'u-budi']);
  });

  it('teks tanpa sebutan menghasilkan daftar kosong', () => {
    expect(extractMentions('tanpa sebutan', members)).toEqual([]);
  });
});

describe('findMentionQuery', () => {
  it('mengenali @kata yang sedang diketik di posisi kursor', () => {
    expect(findMentionQuery('halo @Bu', 8)).toEqual({ start: 5, query: 'Bu' });
  });

  it('@ kosong tepat sebelum kursor = query kosong', () => {
    expect(findMentionQuery('halo @', 6)).toEqual({ start: 5, query: '' });
  });

  it('bukan sebutan bila ada spasi setelah kata atau @ di tengah kata', () => {
    expect(findMentionQuery('halo @Budi ', 11)).toBeNull();
    expect(findMentionQuery('mail@Bu', 7)).toBeNull();
    expect(findMentionQuery('tanpa', 5)).toBeNull();
  });
});

describe('insertMention', () => {
  it('mengganti @query dengan @Nama; spasi yang sudah ada dipakai ulang', () => {
    expect(insertMention('halo @Bu ya', 5, 8, 'Budi Santoso')).toEqual({
      text: 'halo @Budi Santoso ya',
      caret: 19,
    });
  });

  it('menambah spasi bila tidak ada teks sesudahnya', () => {
    expect(insertMention('halo @Bu', 5, 8, 'Sari')).toEqual({ text: 'halo @Sari ', caret: 11 });
  });
});
