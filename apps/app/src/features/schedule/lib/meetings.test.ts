import type { MeetingAnswer } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import {
  describeReplies,
  meetingFields,
  meetingToDraft,
  newMeetingDraft,
  normalizeLink,
  validateMeeting,
} from './meetings';

const t = ((key: string, o?: { count: number }) =>
  `${o?.count ?? ''}${key.split('.').at(-1) ?? ''}`) as unknown as TFunction;

const START = { day: '2026-12-28', time: '09:00' };

describe('tautan rapat', () => {
  it('melengkapi https dan membiarkan yang kosong', () => {
    expect(normalizeLink(' meet.google.com/abc ')).toBe('https://meet.google.com/abc');
    expect(normalizeLink('http://contoh.id')).toBe('http://contoh.id');
    expect(normalizeLink('  ')).toBeNull();
  });
  it('menolak yang bukan alamat web', () => {
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'nanti saja', 'zoom']) {
      expect(normalizeLink(bad)).toBeUndefined();
    }
    const draft = { ...newMeetingDraft(START), link: 'javascript:alert(1)' };
    expect(validateMeeting(draft)).toEqual(['title', 'link']);
  });
});

describe('isian rapat', () => {
  it('kembali utuh setelah disimpan lalu dibuka lagi', () => {
    const draft = newMeetingDraft(START);
    draft.event.title = 'Rapat pekanan';
    draft.event.repeat = { freq: 'weekly', interval: 1, days: ['MO'] };
    draft.link = 'https://meet.example.com/a';
    const fields = meetingFields(draft, 'Asia/Jakarta');
    const row = {
      ...fields,
      id: 'm',
      user_id: 'u',
      space_id: 's',
      created_at: '',
      updated_at: '',
      deleted_at: null,
    };
    expect(meetingFields(meetingToDraft(row), 'Asia/Jakarta')).toEqual(fields);
  });
});

describe('describeReplies', () => {
  it('hanya anggota yang masih ada, tanpa angka nol', () => {
    const replies = new Map<string, MeetingAnswer>([
      ['a', 'yes'],
      ['b', 'yes'],
      ['c', 'no'],
      ['keluar', 'maybe'],
    ]);
    expect(describeReplies(replies, new Set(['a', 'b', 'c']), t)).toBe('2yes, 1no');
    expect(describeReplies(undefined, new Set(['a']), t)).toBe('none');
  });
});
