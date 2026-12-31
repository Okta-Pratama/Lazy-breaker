import type { RowOf } from '@lazy-breaker/core';
import { describe, expect, it } from 'vitest';
import { cardDraft, cardErrors, cardPatch, type CardDraft } from './card-draft';

const TZ = 'Asia/Jakarta';
const NOW = new Date('2026-12-09T10:00:00+07:00');

const CARD: RowOf<'cards'> = {
  id: 'c1',
  user_id: 'u1',
  space_id: 's1',
  board_id: 'b1',
  column_id: 'k1',
  title: 'Laporan',
  description: 'Bab 1',
  activity_type_id: null,
  priority: 2,
  labels: ['kuliah'],
  checklist: [{ id: 'i1', text: 'ERD', done: false }],
  // 23.59 WIB: tenggat tanpa jam.
  due_at: '2026-12-10T16:59:00.000Z',
  estimate_minutes: 30,
  position: 1,
  completed_at: null,
  linked_whiteboard_id: null,
  linked_whiteboard_frame_id: null,
  linked_book_id: null,
  assignee_id: null,
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
  deleted_at: null,
};

const patch = (over: Partial<CardDraft>, card = CARD) => {
  const before = cardDraft(card, TZ);
  return cardPatch(before, { ...before, ...over }, TZ, NOW);
};

describe('cardDraft', () => {
  it('23.59 berarti tanpa jam; jam lain ditulis', () => {
    expect(cardDraft(CARD, TZ)).toMatchObject({ day: '2026-12-10', clock: '' });
    const at20 = { ...CARD, due_at: '2026-12-10T13:00:00.000Z' };
    expect(cardDraft(at20, TZ)).toMatchObject({ day: '2026-12-10', clock: '20:00' });
    expect(cardDraft({ ...CARD, due_at: null }, TZ)).toMatchObject({ day: '', clock: '' });
  });
});

describe('cardPatch', () => {
  it('yang tidak diubah tidak ikut disimpan, supaya perubahan orang lain tidak tertimpa', () => {
    expect(patch({})).toEqual({});
    expect(patch({ priority: '3' })).toEqual({ priority: 3 });
  });

  it('tenggat tanpa jam berarti sampai akhir hari, dan bisa dikosongkan', () => {
    expect(patch({ day: '2026-12-12' })).toEqual({ due_at: '2026-12-12T16:59:00.000Z' });
    expect(patch({ clock: '08:30' })).toEqual({ due_at: '2026-12-10T01:30:00.000Z' });
    expect(patch({ day: '' })).toEqual({ due_at: null });
  });

  it('butir dan label yang sudah diketik ikut tersimpan walau "Tambah" belum ditekan', () => {
    expect(patch({ newItems: { untitled: ' Uji coba ' } }).checklist).toEqual([
      CARD.checklist[0],
      { id: expect.any(String) as string, text: 'Uji coba', done: false },
    ]);
    expect(patch({ newLabel: 'penting, kuliah' })).toEqual({ labels: ['kuliah', 'penting'] });
  });

  it('isian yang salah tidak disimpan, isian lain tetap', () => {
    expect(patch({ title: '  ', estimate: '-5', priority: '1' })).toEqual({ priority: 1 });
  });

  it('yang dikosongkan menjadi null', () => {
    expect(patch({ description: ' ', estimate: '' })).toEqual({
      description: null,
      estimate_minutes: null,
    });
  });
});

describe('cardErrors', () => {
  const errors = (over: Partial<CardDraft>) => cardErrors({ ...cardDraft(CARD, TZ), ...over });

  it('judul kosong, perkiraan bukan angka bulat, dan jam tanpa tanggal', () => {
    expect(errors({})).toEqual([]);
    expect(errors({ title: ' ' })).toEqual(['title']);
    expect(errors({ estimate: '0' })).toEqual(['estimate']);
    expect(errors({ day: '', clock: '08:00' })).toEqual(['due']);
  });
});
