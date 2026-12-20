/**
 * Tautan "jadwal baru yang sudah terisi" untuk fitur lain (AI Coach "Terapkan" saran add_event).
 * Hanya mengisi form; tidak ada yang tersimpan sebelum pengguna menekan Simpan.
 */
import type { EventDraft } from './draft';

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface ScheduleDraftPrefill {
  title: string;
  startTime: string;
  durationMinutes: number;
}

export function newScheduleLink(prefill: ScheduleDraftPrefill): string {
  const params = new URLSearchParams({
    kind: 'routine',
    title: prefill.title,
    start: prefill.startTime,
    duration: String(prefill.durationMinutes),
  });
  return `/schedule/new?${params.toString()}`;
}

/** Nilai dari URL divalidasi; yang tidak sah diabaikan (form memakai bawaan). */
export function prefillFromParams(params: URLSearchParams): Partial<EventDraft> {
  const out: Partial<EventDraft> = {};
  const title = params.get('title')?.trim();
  if (title) out.title = title.slice(0, 60);
  const start = params.get('start');
  if (start && CLOCK.test(start)) out.startTime = start;
  const duration = Number(params.get('duration'));
  if (Number.isInteger(duration) && duration >= 5 && duration <= 240)
    out.durationMinutes = duration;
  return out;
}
