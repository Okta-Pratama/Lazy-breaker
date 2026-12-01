import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.oktapratama.lazybreaker',
  appName: 'Lazy Breaker',
  // Hasil `vite build`: Android membungkus build web yang sama dengan Web dan Windows.
  webDir: 'dist',
};

export default config;
