import {
  capabilitiesFor,
  createPlatform,
  type Platform,
  type SoundConfigPayload,
  type SoundModePort,
  type WakeAlarmPort,
  type WakeNativeConfigPayload,
  type WakePermissions,
  type WakePermissionType,
  type WakePullResult,
  type WakeStatus,
  type WakeTestOptions,
} from '@lazy-breaker/platform';
import { FakeGuard } from './fake-guard';
import { FakeIdle } from './fake-idle';

/** WakeAlarmPort palsu untuk tes UI/sinkron Wake Up; semua keadaan bisa diatur & diperiksa. */
export class FakeWakeAlarm implements WakeAlarmPort {
  permissions: WakePermissions = {
    exactAlarm: false,
    fullScreenIntent: false,
    notifications: true,
    camera: false,
  };
  status: WakeStatus = { configGeneratedAt: null, next: null };
  pull: WakePullResult = { logs: [], cursor: 'c1' };
  readonly applied: WakeNativeConfigPayload[] = [];
  readonly opened: WakePermissionType[] = [];
  readonly tests: WakeTestOptions[] = [];
  private listeners = new Set<(e: { logId: string }) => void>();

  isSupported = () => true;
  getPermissionStatus = () => Promise.resolve({ ...this.permissions });
  openPermissionSettings = (type: WakePermissionType) => {
    this.opened.push(type);
    // Meniru pengguna yang langsung mengizinkan di layar sistem.
    this.permissions = { ...this.permissions, [type]: true };
    return Promise.resolve();
  };
  applyConfig = (config: WakeNativeConfigPayload) => {
    this.applied.push(config);
    return Promise.resolve();
  };
  getStatus = () => Promise.resolve({ ...this.status });
  testRing = (options: WakeTestOptions) => {
    this.tests.push(options);
    return Promise.resolve();
  };
  pullLogs = () => {
    const result = this.pull;
    this.pull = { logs: [], cursor: result.cursor };
    return Promise.resolve(result);
  };
  onDismissed = (cb: (e: { logId: string }) => void) => {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  };

  dismiss(logId: string) {
    for (const cb of this.listeners) cb({ logId });
  }
}

/** SoundModePort palsu; `access` menirukan izin Jangan Ganggu. */
export class FakeSoundMode implements SoundModePort {
  access = true;
  readonly applied: SoundConfigPayload[] = [];
  opened = 0;
  isSupported = () => true;
  hasAccess = () => Promise.resolve(this.access);
  openAccessSettings = () => {
    this.opened += 1;
    return Promise.resolve();
  };
  applyConfig = (config: SoundConfigPayload) => {
    this.applied.push(config);
    return Promise.resolve();
  };
}

/** Platform "android" untuk tes Wake Up: adapter web + FakeWakeAlarm (+ FakeGuard). */
export function androidPlatformWithWake(
  wake: FakeWakeAlarm,
  guard = new FakeGuard(),
  sound = new FakeSoundMode(),
): Platform {
  return {
    ...createPlatform('web'),
    idle: new FakeIdle(),
    kind: 'android',
    capabilities: capabilitiesFor('android'),
    guard,
    wakeAlarm: wake,
    soundMode: sound,
  };
}
