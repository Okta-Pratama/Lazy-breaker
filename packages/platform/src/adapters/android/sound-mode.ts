import { registerPlugin } from '@capacitor/core';
import type { SoundConfigPayload, SoundModePort } from '../../ports';

/** Bentuk mentah SoundModePlugin.kt (apps/app/android/.../sound/SoundModePlugin.kt). */
export interface SoundModePluginApi {
  getStatus(): Promise<{ access: boolean }>;
  openAccessSettings(): Promise<void>;
  applyConfig(options: { config: SoundConfigPayload }): Promise<void>;
}

export function createAndroidSoundMode(
  plugin: SoundModePluginApi = registerPlugin<SoundModePluginApi>('SoundMode'),
): SoundModePort {
  return {
    isSupported: () => true,
    hasAccess: async () => (await plugin.getStatus()).access,
    openAccessSettings: () => plugin.openAccessSettings(),
    applyConfig: (config) => plugin.applyConfig({ config }),
  };
}
