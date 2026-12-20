import type { BlockScreen, BlockScreenPort } from '../../ports';
import {
  isWindowsHost,
  subscribe,
  tauriInvoke,
  tauriListen,
  type Invoke,
  type Listen,
} from './tauri';

/** Jendela `block` (service.rs) membaca isinya lewat perintah dan event `guard://block`. */
export function createDesktopBlockScreen(
  call: Invoke = tauriInvoke,
  listen: Listen = tauriListen,
  supported: boolean = isWindowsHost(),
): BlockScreenPort {
  return {
    isSupported: () => supported,
    current: () => call('guard_block_state') as Promise<BlockScreen | null>,
    onChange: (cb) => subscribe(listen('guard://block', (p) => cb(p as BlockScreen))),
    close: async () => {
      await call('guard_block_close');
    },
    emergencyUnlock: async () => (await call('guard_emergency_unlock')) === true,
    openRoute: async (route) => {
      await call('guard_open_route', { route });
    },
  };
}
