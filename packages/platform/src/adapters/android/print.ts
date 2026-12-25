import { registerPlugin } from '@capacitor/core';
import type { PrintPort } from '../../ports';

/** Bentuk mentah PrintPlugin.kt; `window.print()` tidak berfungsi di WebView Android. */
export interface PrintPluginApi {
  print(options: { title: string }): Promise<void>;
}

export function createAndroidPrint(
  plugin: PrintPluginApi = registerPlugin<PrintPluginApi>('Print'),
): PrintPort {
  return { print: (title) => plugin.print({ title }) };
}
