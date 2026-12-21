/**
 * Edge Function `storage-cleanup` (About #151): menghapus file Storage yang yatim.
 *
 * Keputusan "file mana yang yatim" ada di SQL `public.storage_orphans()` (dites pgTAP); file ini
 * hanya memanggilnya dan menghapus lewat Storage API (DELETE langsung ke storage.objects ditolak
 * Supabase). Dipicu pg_cron tiap Minggu dengan header `x-cron-secret`.
 *
 * Secrets (Supabase → Edge Functions → Secrets):
 * - `STORAGE_CLEANUP_CRON_SECRET`: sama dengan `storage_cleanup_cron_secret` di Vault.
 * - `STORAGE_CLEANUP_DRY_RUN`: hanya nilai `false` yang benar-benar menghapus. Bawaan = uji coba
 *   (hanya mencatat), supaya penghapusan permanen baru terjadi setelah pemilik memeriksa lognya.
 * `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` disediakan otomatis oleh Supabase.
 */
import { createClient } from 'npm:@supabase/supabase-js@^2';

const BATCH_LIMIT = 500;
const GRACE = '30 days';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const expectedSecret = Deno.env.get('STORAGE_CLEANUP_CRON_SECRET') ?? '';
const dryRun = Deno.env.get('STORAGE_CLEANUP_DRY_RUN') !== 'false';

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

type Orphan = { bucket_id: string; name: string };

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const secret = req.headers.get('x-cron-secret');
  if (!expectedSecret || !secret || !safeEqual(secret, expectedSecret)) {
    return json(401, { error: 'unauthorized' });
  }

  const { data, error } = await supabase.rpc('storage_orphans', {
    p_grace: GRACE,
    p_limit: BATCH_LIMIT,
  });
  if (error) {
    console.error('storage-cleanup: gagal membaca daftar', error.message);
    return json(500, { error: 'list_failed' });
  }

  const byBucket = new Map<string, string[]>();
  for (const row of (data ?? []) as Orphan[]) {
    const list = byBucket.get(row.bucket_id) ?? [];
    list.push(row.name);
    byBucket.set(row.bucket_id, list);
  }

  const summary: Record<string, { found: number; removed: number; failed: number }> = {};
  for (const [bucket, paths] of byBucket) {
    summary[bucket] = { found: paths.length, removed: 0, failed: 0 };
    if (dryRun) {
      // Log ini yang diperiksa pemilik sebelum mematikan mode uji coba.
      for (const path of paths) console.log(`storage-cleanup [uji coba] ${bucket}/${path}`);
      continue;
    }
    // Storage API menerima banyak path sekaligus; dibagi per 100 agar satu kegagalan tidak
    // menggagalkan seluruh putaran.
    for (let i = 0; i < paths.length; i += 100) {
      const chunk = paths.slice(i, i + 100);
      const removed = await supabase.storage.from(bucket).remove(chunk);
      if (removed.error) {
        summary[bucket].failed += chunk.length;
        console.error(`storage-cleanup: gagal menghapus di ${bucket}`, removed.error.message);
      } else {
        summary[bucket].removed += removed.data?.length ?? 0;
      }
    }
  }

  console.log('storage-cleanup selesai', JSON.stringify({ dryRun, summary }));
  return json(200, { dryRun, summary });
});
