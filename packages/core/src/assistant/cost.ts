import { z } from 'zod';

/** Pemakaian token di balasan DeepSeek. */
export const tokenUsageSchema = z.object({
  prompt_cache_hit_tokens: z.number().nonnegative().catch(0).default(0),
  prompt_tokens: z.number().nonnegative(),
  completion_tokens: z.number().nonnegative(),
});
export type TokenUsage = z.infer<typeof tokenUsageSchema>;

/**
 * Harga `deepseek-flash` per sejuta token dalam dolar, di luar jam sibuk (dibaca 2026-12-31,
 * https://api-docs.deepseek.com/quick_start/pricing/). Per token angkanya sama dalam sepersejuta
 * dolar. AriaRouter memasang harga yang sama (dibaca 2027-01-01)
 * tanpa menyebut jam sibuk, jadi di jam itu perkiraan ini bisa lebih tinggi dari tagihannya.
 * Mengganti `DEEPSEEK_MODEL` berarti angka ini ikut diperiksa.
 */
const PRICE = { hit: 0.003, miss: 0.15, output: 0.6 } as const;

/** Senin sampai Jumat 01.00-04.00 dan 06.00-10.00 UTC harganya dua kali lipat. */
export function isPeakHour(at: Date): boolean {
  const day = at.getUTCDay();
  const hour = at.getUTCHours();
  return day > 0 && day < 6 && ((hour >= 1 && hour < 4) || (hour >= 6 && hour < 10));
}

/** Biaya satu permintaan dalam sepersejuta dolar, dibulatkan ke atas. */
export function costMicros(usage: TokenUsage, at: Date): number {
  const hit = Math.min(usage.prompt_cache_hit_tokens, usage.prompt_tokens);
  const miss = usage.prompt_tokens - hit;
  const base = hit * PRICE.hit + miss * PRICE.miss + usage.completion_tokens * PRICE.output;
  return Math.ceil(base * (isPeakHour(at) ? 2 : 1));
}

/**
 * Harga `gemini-3.5-flash-lite` berbayar per sejuta token, termasuk token berpikirnya (dibaca
 * 2027-01-01, https://ai.google.dev/gemini-api/docs/pricing). Tingkat gratisnya tidak ditagih.
 * Mengganti `GEMINI_MODEL` berarti angka ini ikut diperiksa.
 */
const GEMINI_PRICE = { input: 0.3, output: 2.5 } as const;

export function geminiCostMicros(usage: TokenUsage): number {
  return Math.ceil(
    usage.prompt_tokens * GEMINI_PRICE.input + usage.completion_tokens * GEMINI_PRICE.output,
  );
}

/**
 * Dipesan sebelum bertanya ke AI, lalu diganti biaya sebenarnya. Perkiraan atas untuk satu foto
 * di AI yang paling mahal, supaya permintaan yang bersamaan tidak melewati batas bulanan.
 */
export const RESERVED_MICROS = 6000;
