import type { PluginListenerHandle } from '@capacitor/core';
import type { Unsubscribe } from '../../types';

/** Listener Capacitor dipasang async; ubah jadi fungsi berhenti yang sinkron. */
export function subscribe(handle: Promise<PluginListenerHandle>): Unsubscribe {
  let removed = false;
  let active: PluginListenerHandle | undefined;
  // Plugin native bisa tidak ada (APK lama, web): listener tidak terpasang, tanpa unhandled rejection.
  handle.then(
    (h) => {
      if (removed) void h.remove();
      else active = h;
    },
    () => undefined,
  );
  return () => {
    removed = true;
    void active?.remove();
  };
}
