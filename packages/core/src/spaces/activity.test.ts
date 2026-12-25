import { describe, expect, it } from 'vitest';
import type { SpaceActivityRow } from '../schemas';
import { describeActivity, notificationsFor } from './activity';

const SPACE = '01938a6e-6c00-7000-8000-0000000000aa';
const CARD = '01938a6e-6c00-7000-8000-0000000000cc';
const BOARD = '01938a6e-6c00-7000-8000-0000000000bb';
const ME = '11111111-1111-4111-8111-111111111111';
const BUDI = '22222222-2222-4222-8222-222222222222';
const SARI = '33333333-3333-4333-8333-333333333333';
const TS = '2026-12-07T08:00:00+00:00';

let n = 0;
function row(
  kind: SpaceActivityRow['kind'],
  actor: string | null,
  payload: Record<string, unknown>,
  ref: { table?: string; id?: string | null } = {},
): SpaceActivityRow {
  n += 1;
  return {
    id: `01938a6e-6c00-7000-8000-${String(n).padStart(12, '0')}`,
    space_id: SPACE,
    user_id: actor,
    kind,
    ref_table: ref.table ?? 'cards',
    ref_id: ref.id === undefined ? CARD : ref.id,
    payload,
    created_at: TS,
    updated_at: TS,
  };
}

const names: Record<string, string> = { [ME]: 'Kamu', [BUDI]: 'Budi', [SARI]: 'Sari' };
const nameOf = (id: string | null) => (id ? (names[id] ?? '?') : 'Sistem');

describe('describeActivity', () => {
  it('kartu dipindah: pelaku, judul, kolom asal & tujuan', () => {
    expect(
      describeActivity(
        row('card_moved', BUDI, { title: 'Laporan', board_id: BOARD, from: 'To Do', to: 'Review' }),
        nameOf,
      ),
    ).toEqual({
      key: 'spaces.activity.card_moved',
      params: { actor: 'Budi', title: 'Laporan', from: 'To Do', to: 'Review' },
      cardId: CARD,
      boardId: BOARD,
    });
  });

  it('kartu ditugaskan menyebut nama penerima tugas', () => {
    const view = describeActivity(
      row('card_assigned', BUDI, { title: 'Laporan', board_id: BOARD, assignee_id: SARI }),
      nameOf,
    );
    expect(view.params).toEqual({ actor: 'Budi', title: 'Laporan', assignee: 'Sari' });
  });

  it('menugaskan diri sendiri = mengambil tugas, bukan "Budi menugaskan ke Budi"', () => {
    const view = describeActivity(
      row('card_assigned', BUDI, { title: 'Laporan', board_id: BOARD, assignee_id: BUDI }),
      nameOf,
    );
    expect(view).toMatchObject({
      key: 'spaces.activity.card_taken',
      params: { actor: 'Budi', title: 'Laporan' },
      cardId: CARD,
    });
  });

  it('komentar membawa cuplikan', () => {
    const view = describeActivity(
      row('comment_added', SARI, { title: 'Laporan', board_id: BOARD, excerpt: 'Siap!' }),
      nameOf,
    );
    expect(view.key).toBe('spaces.activity.comment_added');
    expect(view.params).toEqual({ actor: 'Sari', title: 'Laporan', excerpt: 'Siap!' });
  });

  it('ganti peran memakai kunci peran (diterjemahkan UI) dan nama anggota', () => {
    const view = describeActivity(
      row(
        'member_role_changed',
        ME,
        { from: 'editor', to: 'admin' },
        {
          table: 'space_members',
          id: BUDI,
        },
      ),
      nameOf,
    );
    expect(view).toEqual({
      key: 'spaces.activity.member_role_changed',
      params: { actor: 'Kamu', member: 'Budi', fromRole: 'editor', toRole: 'admin' },
      cardId: null,
      boardId: null,
    });
  });

  it('anggota bergabung membawa perannya', () => {
    const view = describeActivity(
      row('member_joined', SARI, { role: 'viewer' }, { table: 'space_members', id: SARI }),
      nameOf,
    );
    expect(view.params).toEqual({ actor: 'Sari', member: 'Sari', role: 'viewer' });
  });

  it('sesi tim: mulai, selesai (durasi), idle dibuang/dihitung (menit)', () => {
    expect(
      describeActivity(row('session_started', BUDI, { title: 'Desain', board_id: BOARD }), nameOf),
    ).toMatchObject({
      key: 'spaces.activity.session_started',
      params: { actor: 'Budi', title: 'Desain' },
      cardId: CARD,
    });
    expect(
      describeActivity(
        row('session_finished', BUDI, { title: 'Desain', active_seconds: 5400 }),
        nameOf,
      ),
    ).toMatchObject({ params: { actor: 'Budi', title: 'Desain' }, durationSeconds: 5400 });
    expect(
      describeActivity(row('idle_discarded', BUDI, { title: 'Desain', idle_seconds: 600 }), nameOf)
        .params,
    ).toEqual({ actor: 'Budi', title: 'Desain', minutes: '10' });
    expect(
      describeActivity(
        row('idle_kept', BUDI, { title: 'Desain', idle_seconds: 600, kept_seconds: 300 }),
        nameOf,
      ).params,
    ).toEqual({ actor: 'Budi', title: 'Desain', minutes: '5' });
  });

  it('payload rusak tidak membuat error (teks kosong)', () => {
    const view = describeActivity(row('card_created', null, { title: 42 }), nameOf);
    expect(view.params).toEqual({ actor: 'Sistem', title: '' });
    expect(view.boardId).toBeNull();
  });
});

describe('notificationsFor', () => {
  it('ditugaskan ke saya, disebut, dan kartu saya selesai; bukan aksi saya sendiri', () => {
    const rows = [
      row('card_assigned', BUDI, { title: 'A', board_id: BOARD, assignee_id: ME }),
      row('card_assigned', BUDI, { title: 'B', board_id: BOARD, assignee_id: SARI }),
      row('comment_added', SARI, { title: 'C', board_id: BOARD, mentions: [ME, BUDI] }),
      row('comment_added', SARI, { title: 'D', board_id: BOARD, mentions: [BUDI] }),
      row('card_completed', BUDI, { title: 'E', board_id: BOARD, assignee_id: ME }),
      row('card_completed', ME, { title: 'F', board_id: BOARD, assignee_id: ME }),
      row('card_assigned', ME, { title: 'G', board_id: BOARD, assignee_id: ME }),
      row('card_moved', BUDI, { title: 'H', board_id: BOARD, assignee_id: ME }),
    ];
    expect(notificationsFor(rows, ME).map((x) => [x.kind, x.title, x.actorId])).toEqual([
      ['assigned', 'A', BUDI],
      ['mentioned', 'C', SARI],
      ['my_card_done', 'E', BUDI],
    ]);
  });

  it('membawa id kartu, board, dan ruang untuk tautan', () => {
    const [first] = notificationsFor(
      [row('card_assigned', BUDI, { title: 'A', board_id: BOARD, assignee_id: ME })],
      ME,
    );
    expect(first).toMatchObject({ spaceId: SPACE, cardId: CARD, boardId: BOARD, createdAt: TS });
  });
});
