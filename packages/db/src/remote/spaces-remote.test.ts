import { describe, expect, it } from 'vitest';
import { classifySpacesError } from './spaces-remote';

describe('classifySpacesError', () => {
  it('status 0 = offline', () => {
    expect(classifySpacesError({ message: 'Failed to fetch' }, 0).code).toBe('offline');
  });

  it('kode dari raise exception dikenali', () => {
    expect(classifySpacesError({ message: 'SPACE_INVITE_EXPIRED', code: '42501' }, 400).code).toBe(
      'SPACE_INVITE_EXPIRED',
    );
  });

  it('RLS tanpa kode khusus = forbidden; lainnya unknown', () => {
    expect(classifySpacesError({ message: 'row-level security', code: '42501' }, 403).code).toBe(
      'forbidden',
    );
    expect(classifySpacesError({ message: 'aneh' }, 500).code).toBe('unknown');
  });
});
