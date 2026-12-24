import type { Occurrence } from './occurrences';

export type ScheduleItem =
  | { type: 'single'; occurrence: Occurrence }
  | {
      type: 'steps';
      key: string;
      anchorEventId: string;
      start: Date;
      end: Date;
      steps: Occurrence[];
    };

/**
 * Langkah Rangkaian Rutinitas (mandi, sarapan, berangkat) digabung jadi satu baris "Persiapan" di
 * tampilan yang sempit (kolom pekan, garis hari). Satu langkah saja tetap tampil dengan namanya.
 */
export function groupSteps(occurrences: readonly Occurrence[]): ScheduleItem[] {
  const chainOf = (o: Occurrence) =>
    o.kind === 'step' && o.anchorEventId ? `${o.anchorEventId}:${o.date}` : null;
  const chains = new Map<string, Occurrence[]>();
  for (const o of occurrences) {
    const chain = chainOf(o);
    if (chain) chains.set(chain, [...(chains.get(chain) ?? []), o]);
  }
  const items: ScheduleItem[] = [];
  const done = new Set<string>();
  for (const o of occurrences) {
    const chain = chainOf(o);
    const steps = chain ? (chains.get(chain) ?? []) : [];
    if (!chain || steps.length < 2) {
      items.push({ type: 'single', occurrence: o });
      continue;
    }
    if (done.has(chain)) continue;
    done.add(chain);
    items.push({
      type: 'steps',
      key: `steps:${chain}`,
      anchorEventId: o.anchorEventId ?? '',
      start: new Date(Math.min(...steps.map((s) => s.start.getTime()))),
      end: new Date(Math.max(...steps.map((s) => s.end.getTime()))),
      steps,
    });
  }
  return items;
}
