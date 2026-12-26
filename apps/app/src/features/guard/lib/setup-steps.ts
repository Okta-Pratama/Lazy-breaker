import type { GuardPermissions } from '@lazy-breaker/platform';

const STEPS = [
  'intro',
  'usageAccess',
  'overlay',
  'notifications',
  'battery',
  'apps',
  'quota',
  'test',
] as const;
export type SetupStepName = (typeof STEPS)[number];

/**
 * Langkah pemasangan kunci yang masih perlu (04 §6): izin yang sudah ada dan pilihan yang sudah
 * dibuat tidak ditanyakan lagi. Windows tidak punya izin per aplikasi maupun penghemat baterai.
 */
export function setupSteps({
  wanted,
  desktop,
  permissions,
  first,
}: {
  /** Langkah di alamatnya (`?step=`), mis. dari "Tambah aplikasi". */
  wanted: string | null;
  desktop: boolean;
  permissions: GuardPermissions;
  /** Belum ada aplikasi yang dibatasi di perangkat ini. */
  first: boolean;
}): [SetupStepName, ...SetupStepName[]] {
  const known = STEPS.find((s) => s === wanted);
  if (!first && (known === 'apps' || known === 'battery' || known === 'test')) return [known];
  const needed: Record<SetupStepName, boolean> = {
    intro: first,
    usageAccess: !desktop && !permissions.usageAccess,
    overlay: !desktop && !permissions.overlay,
    notifications: !desktop && first && !permissions.notifications,
    battery: !desktop && first && !permissions.ignoringBatteryOptimizations,
    apps: first,
    quota: first,
    test: first,
  };
  const [head, ...rest] = STEPS.filter((s) => needed[s] || s === known);
  return head ? [head, ...rest] : ['test'];
}
