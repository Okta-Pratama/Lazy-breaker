import { describe, expect, it } from 'vitest';
import {
  SPACE_COLORS,
  defaultSpaceColor,
  inviteLink,
  isInviteWaiting,
  notificationIdFor,
  normalizeSpaceName,
  parseInviteToken,
  spaceErrorCode,
  callName,
  spaceInitials,
} from './meta';

const TOKEN = 'a'.repeat(24) + '0123456789abcdef01234567';

describe('callName', () => {
  it('kata pertama; gelar dan inisial membawa kata sesudahnya', () => {
    expect(callName('Sari Wulandari Kusumaningtyas')).toBe('Sari');
    expect(callName('Raka')).toBe('Raka');
    expect(callName('M. Rizki Ramadhan')).toBe('M. Rizki');
    expect(callName('Dr. H. Budi Santoso')).toBe('Dr. H. Budi');
    expect(callName('Al Ghazali')).toBe('Al Ghazali');
    expect(callName('  Bo Li ')).toBe('Bo Li');
    expect(callName('')).toBe('');
  });
});

describe('spaceInitials', () => {
  it('dua huruf pertama dari dua kata pertama', () => {
    expect(spaceInitials('Tim Desain')).toBe('TD');
    expect(spaceInitials('kelompok skripsi bersama')).toBe('KS');
  });

  it('satu kata = dua huruf pertamanya', () => {
    expect(spaceInitials('Marketing')).toBe('MA');
  });

  it('mengabaikan simbol & spasi berlebih; kosong jadi tanda tanya', () => {
    expect(spaceInitials('  #tim   QA ')).toBe('TQ');
    expect(spaceInitials('!!!')).toBe('?');
  });
});

describe('defaultSpaceColor', () => {
  it('selalu salah satu warna palet dan stabil untuk id yang sama', () => {
    const id = '01938a6e-6c00-7000-8000-000000000001';
    expect(SPACE_COLORS).toContain(defaultSpaceColor(id));
    expect(defaultSpaceColor(id)).toBe(defaultSpaceColor(id));
  });

  it('id berbeda bisa mendapat warna berbeda', () => {
    const colors = new Set(
      Array.from({ length: 20 }, (_, i) =>
        defaultSpaceColor(`01938a6e-6c00-7000-8000-${String(i).padStart(12, '0')}`),
      ),
    );
    expect(colors.size).toBeGreaterThan(1);
  });
});

describe('normalizeSpaceName', () => {
  it('memangkas & merapikan spasi; null bila kosong atau > 60 karakter', () => {
    expect(normalizeSpaceName('  Tim   Desain ')).toBe('Tim Desain');
    expect(normalizeSpaceName('   ')).toBeNull();
    expect(normalizeSpaceName('x'.repeat(61))).toBeNull();
    expect(normalizeSpaceName('x'.repeat(60))).toBe('x'.repeat(60));
  });
});

describe('inviteLink & parseInviteToken', () => {
  it('menyusun tautan /invite/{token}', () => {
    expect(inviteLink('https://lazy-breaker.vercel.app/', TOKEN)).toBe(
      `https://lazy-breaker.vercel.app/invite/${TOKEN}`,
    );
  });

  it('menerima token saja, tautan lengkap, atau tautan dengan spasi', () => {
    expect(parseInviteToken(TOKEN)).toBe(TOKEN);
    expect(parseInviteToken(` https://x.test/invite/${TOKEN}?utm=wa `)).toBe(TOKEN);
    expect(parseInviteToken(TOKEN.toUpperCase())).toBe(TOKEN);
  });

  it('menolak masukan yang bukan token', () => {
    expect(parseInviteToken('halo')).toBeNull();
    expect(parseInviteToken(`https://x.test/invite/${TOKEN.slice(1)}`)).toBeNull();
  });
});

describe('isInviteWaiting', () => {
  const NOW = new Date('2026-12-28T02:00:00Z');
  const invite = { expires_at: '2027-01-02T00:00:00Z', max_uses: 1, used_count: 0 };

  it('menunggu selama belum lewat dan masih bisa dipakai', () => {
    expect(isInviteWaiting(invite, NOW)).toBe(true);
    expect(isInviteWaiting({ ...invite, max_uses: null, used_count: 9 }, NOW)).toBe(true);
  });

  it('yang sudah diterima atau kedaluwarsa bukan lagi undangan yang menunggu', () => {
    expect(isInviteWaiting({ ...invite, used_count: 1 }, NOW)).toBe(false);
    expect(isInviteWaiting({ ...invite, expires_at: '2026-12-27T00:00:00Z' }, NOW)).toBe(false);
  });
});

describe('spaceErrorCode', () => {
  it('mengenali kode dari pesan error Postgres/Supabase', () => {
    expect(spaceErrorCode('SPACE_INVITE_EXPIRED')).toBe('SPACE_INVITE_EXPIRED');
    expect(spaceErrorCode('new row violates ... OWNER_MUST_TRANSFER')).toBe('OWNER_MUST_TRANSFER');
    expect(spaceErrorCode('CARD_ASSIGNEE_NOT_MEMBER')).toBe('CARD_ASSIGNEE_NOT_MEMBER');
  });

  it('pesan lain = unknown', () => {
    expect(spaceErrorCode('Failed to fetch')).toBe('unknown');
    expect(spaceErrorCode(undefined)).toBe('unknown');
  });
});

describe('notificationIdFor', () => {
  it('bilangan bulat positif 31-bit yang stabil per baris riwayat', () => {
    const id = notificationIdFor('0193a000-0000-7000-8000-000000000001');
    expect(Number.isInteger(id)).toBe(true);
    expect(id).toBeGreaterThan(0);
    expect(id).toBeLessThanOrEqual(0x7fffffff);
    expect(notificationIdFor('0193a000-0000-7000-8000-000000000001')).toBe(id);
    expect(notificationIdFor('0193a000-0000-7000-8000-000000000002')).not.toBe(id);
  });
});
