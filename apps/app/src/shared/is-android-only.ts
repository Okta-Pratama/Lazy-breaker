import { platformsWith, type Capabilities } from '@lazy-breaker/platform';

/** True jika hanya aplikasi Android yang punya kemampuan ini (mis. Wake Up). */
export function isAndroidOnly(capability: keyof Capabilities): boolean {
  const kinds = platformsWith(capability);
  return kinds.length === 1 && kinds[0] === 'android';
}
