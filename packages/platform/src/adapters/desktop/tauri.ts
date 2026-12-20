import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import type { Unsubscribe } from '../../types';

export type Invoke = (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
/** `listen` Tauri yang disederhanakan: kembalikan fungsi lepas (async). */
export type Listen = (event: string, cb: (payload: unknown) => void) => Promise<() => void>;

export const tauriInvoke: Invoke = invoke;

export const tauriListen: Listen = (event, cb) => listen(event, (e) => cb(e.payload));

/** Listener Tauri dipasang async; ubah jadi fungsi berhenti yang sinkron. */
export function subscribe(handle: Promise<() => void>): Unsubscribe {
  let removed = false;
  let active: (() => void) | undefined;
  handle.then(
    (unlisten) => {
      if (removed) unlisten();
      else active = unlisten;
    },
    () => undefined,
  );
  return () => {
    removed = true;
    active?.();
  };
}

/** Lazy Guard komputer hanya untuk Windows (API Win32); `tauri dev` di Mac tetap jalan tanpa Guard. */
export function isWindowsHost(): boolean {
  return typeof navigator !== 'undefined' && /Windows/i.test(navigator.userAgent);
}
