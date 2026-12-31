import { describe, expect, it } from 'vitest';
import {
  countUnread,
  dueNotices,
  filterNotices,
  groupNotices,
  isUnread,
  mergeNotices,
  noticeDay,
  noticeToMention,
  type Notice,
} from './notices';

const NOW = new Date('2026-12-30T03:20:00Z'); // 10.20 WIB
const TZ = 'Asia/Jakarta';

const notice = (over: Partial<Notice> = {}): Notice => ({
  id: 'a',
  key: 'a',
  kind: 'schedule',
  title: 'Kuliah',
  body: 'Mulai 09.30',
  at: '2026-12-30T02:15:00.000Z',
  href: '/schedule/a',
  ...over,
});

describe('mergeNotices', () => {
  it('yang sudah lewat dipertahankan, yang belum diganti rencana baru', () => {
    const past = notice({ id: 'lewat' });
    const cancelled = notice({ id: 'batal', at: '2026-12-30T05:00:00.000Z' });
    const next = notice({ id: 'baru', at: '2026-12-30T06:00:00.000Z' });
    expect(mergeNotices([past, cancelled], [next], NOW).map((n) => n.id)).toEqual([
      'lewat',
      'baru',
    ]);
  });

  it('rencana yang waktunya sudah lewat tidak menggandakan catatan yang sama', () => {
    const past = notice({ id: 'x' });
    expect(mergeNotices([past], [past], NOW)).toEqual([past]);
  });

  it('dibuang setelah 14 hari', () => {
    const old = notice({ id: 'lama', at: '2026-12-15T00:00:00.000Z' });
    expect(mergeNotices([old], [], NOW)).toEqual([]);
  });
});

describe('dueNotices', () => {
  it('hanya yang sudah waktunya, terbaru di atas', () => {
    const list = [
      notice({ id: '1', key: '1', at: '2026-12-29T02:00:00.000Z' }),
      notice({ id: '2', key: '2', at: '2026-12-30T02:00:00.000Z' }),
      notice({ id: '3', key: '3', at: '2026-12-30T04:00:00.000Z' }),
    ];
    expect(dueNotices(list, NOW, TZ).map((n) => n.id)).toEqual(['2', '1']);
  });

  it('jadwal dan sholat cukup sampai kemarin, uang dan tim tetap ada', () => {
    const at = '2026-12-27T02:00:00.000Z';
    const list = (['schedule', 'prayer', 'money', 'team'] as const).map((kind) =>
      notice({ kind, id: kind, key: kind, at }),
    );
    expect(dueNotices(list, NOW, TZ).map((n) => n.kind)).toEqual(['money', 'team']);
  });

  it('pengingat berulang untuk hal yang sama cukup yang terakhir', () => {
    const list = [
      notice({ id: '10m', key: 'k', at: '2026-12-30T02:20:00.000Z' }),
      notice({ id: 'mulai', key: 'k', at: '2026-12-30T02:30:00.000Z' }),
    ];
    expect(dueNotices(list, NOW, TZ).map((n) => n.id)).toEqual(['mulai']);
  });
});

describe('belum dibaca', () => {
  const read = { before: '2026-12-30T01:00:00.000Z', ids: ['dibaca'] };

  it('jadwal dan sholat tidak pernah menagih dibaca', () => {
    expect(isUnread(notice(), read)).toBe(false);
    expect(isUnread(notice({ kind: 'prayer' }), read)).toBe(false);
  });

  it('uang, tugas, tim, dan saran menunggu dibaca', () => {
    for (const kind of ['money', 'task', 'team', 'advice'] as const) {
      expect(isUnread(notice({ kind }), read)).toBe(true);
    }
    expect(isUnread(notice({ kind: 'money', id: 'dibaca' }), read)).toBe(false);
    expect(isUnread(notice({ kind: 'money', at: '2026-12-30T00:00:00.000Z' }), read)).toBe(false);
  });

  it('dihitung per saringan', () => {
    const list = [
      notice({ kind: 'money', id: 'u' }),
      notice({ kind: 'team', id: 't' }),
      notice({ kind: 'task', id: 'g' }),
      notice({ id: 'j' }),
    ];
    expect(countUnread(list, read, 'all')).toBe(3);
    expect(countUnread(list, read, 'money')).toBe(1);
    expect(countUnread(list, read, 'work')).toBe(2);
    expect(countUnread(list, read, 'schedule')).toBe(0);
  });
});

it('filterNotices: sholat ikut Jadwal, tim ikut Tugas, saran hanya di Semua', () => {
  const list = (['schedule', 'prayer', 'money', 'task', 'team', 'advice'] as const).map((kind) =>
    notice({ kind, id: kind }),
  );
  const ids = (f: Parameters<typeof filterNotices>[1]) => filterNotices(list, f).map((n) => n.id);
  expect(ids('all')).toHaveLength(6);
  expect(ids('schedule')).toEqual(['schedule', 'prayer']);
  expect(ids('money')).toEqual(['money']);
  expect(ids('work')).toEqual(['task', 'team']);
});

it('noticeDay memakai tanggal di zona pengguna', () => {
  // 00.30 WIB tanggal 30 masih tanggal 29 di UTC.
  expect(noticeDay('2026-12-29T17:30:00.000Z', NOW, TZ)).toBe('today');
  expect(noticeDay('2026-12-29T16:30:00.000Z', NOW, TZ)).toBe('yesterday');
  expect(noticeDay('2026-12-27T16:30:00.000Z', NOW, TZ)).toBe('earlier');
});

describe('groupNotices', () => {
  const read = { before: '2026-12-30T00:00:00.000Z', ids: ['3'] };
  const list = [
    notice({ id: '1', kind: 'task' }),
    notice({ id: '2', kind: 'schedule' }),
    notice({ id: '3', kind: 'team' }),
    notice({ id: '4', kind: 'money' }),
    notice({ id: '5', kind: 'prayer' }),
    notice({ id: '6', kind: 'advice', at: '2026-12-28T02:00:00.000Z' }),
  ];
  const ids = (items: readonly Notice[]) => items.map((n) => n.id);

  it('yang belum dibaca, jadwal, dan yang sudah dibaca terpisah tanpa ada yang hilang', () => {
    const groups = groupNotices(list, read);
    expect(ids(groups.fresh)).toEqual(['1', '4']);
    expect(ids(groups.schedule)).toEqual(['2', '5']);
    expect(ids(groups.past)).toEqual(['3', '6']);
  });

  it('yang disebut lebih dulu adalah uang, lalu yang terbaru', () => {
    expect(noticeToMention(groupNotices(list, read).fresh)?.id).toBe('4');
    expect(noticeToMention(list.slice(0, 1))?.id).toBe('1');
    expect(noticeToMention([])).toBeUndefined();
  });
});
