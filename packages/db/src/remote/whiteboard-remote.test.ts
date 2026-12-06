import { describe, expect, it } from 'vitest';
import { classifyRpcError, scenePath } from './whiteboard-remote';

describe('scenePath', () => {
  it('folder pengguna → papan → nama unik .blb (syarat save_whiteboard_file)', () => {
    expect(scenePath('u1', 'b1', 4, 'x9')).toBe('u1/b1/scene-v4-x9.blb');
  });
});

describe('classifyRpcError', () => {
  it('status 0 = offline', () => {
    expect(classifyRpcError({ message: 'TypeError: Failed to fetch' }, 0).code).toBe('offline');
  });
  it('pesan RPC dipetakan ke kode', () => {
    const cases: [string, string][] = [
      ['WHITEBOARD_VERSION_CONFLICT', 'conflict'],
      ['WHITEBOARD_NOT_FOUND', 'not-found'],
      ['WHITEBOARD_SCENE_PATH', 'invalid'],
      ['WHITEBOARD_THUMBNAIL_PATH', 'invalid'],
    ];
    for (const [message, code] of cases) {
      expect(classifyRpcError({ message, code: 'P0001' }, 400).code).toBe(code);
    }
  });
  it('izin ditolak & lainnya', () => {
    expect(classifyRpcError({ message: 'permission denied', code: '42501' }, 403).code).toBe(
      'forbidden',
    );
    expect(classifyRpcError({ message: 'boom' }, 500).code).toBe('unknown');
  });
});
