import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchWithTimeout } from './supabase-client';

/** fetch palsu yang tidak pernah menjawab, kecuali dibatalkan lewat signal. */
function hangingFetch(): typeof fetch {
  return (_input, init) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        reject(init.signal?.reason as Error);
      });
    });
}

const limits = { request: 1_000, functions: 5_000 };

describe('fetchWithTimeout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('permintaan data yang menggantung ditolak setelah batas waktu', async () => {
    const call = fetchWithTimeout(hangingFetch(), limits)('https://x.supabase.co/rest/v1/boards');
    const settled = expect(call).rejects.toMatchObject({ name: 'TimeoutError' });
    await vi.advanceTimersByTimeAsync(1_000);
    await settled;
  });

  it('Edge Function memakai batas yang lebih panjang', async () => {
    let done = false;
    const call = fetchWithTimeout(
      hangingFetch(),
      limits,
    )('https://x.supabase.co/functions/v1/coach-weekly').catch(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(1_000);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(4_000);
    await call;
    expect(done).toBe(true);
  });

  it('Storage tidak dibatasi (unggah/unduh buku besar)', async () => {
    const base = vi.fn<typeof fetch>(() => Promise.resolve(new Response('ok')));
    await fetchWithTimeout(base, limits)('https://x.supabase.co/storage/v1/object/book-files/a');
    expect(base.mock.calls[0]?.[1]).toBeUndefined();
  });

  it('pembatalan dari pemanggil tetap diteruskan', async () => {
    const outer = new AbortController();
    const call = fetchWithTimeout(hangingFetch(), limits)('https://x.supabase.co/auth/v1/logout', {
      signal: outer.signal,
    });
    const settled = expect(call).rejects.toBe('dibatalkan');
    outer.abort('dibatalkan');
    await settled;
  });

  it('jawaban normal diteruskan apa adanya', async () => {
    const base = vi.fn<typeof fetch>(() => Promise.resolve(new Response('isi')));
    const reply = await fetchWithTimeout(base, limits)('https://x.supabase.co/rest/v1/boards');
    expect(await reply.text()).toBe('isi');
  });
});
