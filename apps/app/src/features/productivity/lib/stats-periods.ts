/** Rentang yang bisa dipilih di Perkembangan; namanya sama dengan isian di `Stats`. */
export const STATS_PERIODS = ['recent', 'lastWeek'] as const;
export type StatsPeriod = (typeof STATS_PERIODS)[number];
