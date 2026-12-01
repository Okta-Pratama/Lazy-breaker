/** Dilempar saat fitur dipanggil di platform yang tidak mendukungnya (mis. Guard di web). */
export class PlatformUnsupportedError extends Error {
  constructor(feature: string, platform: string) {
    super(`${feature} tidak didukung di platform ${platform}`);
    this.name = 'PlatformUnsupportedError';
  }
}
