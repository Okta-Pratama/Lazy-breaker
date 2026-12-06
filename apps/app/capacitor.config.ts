import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.oktapratama.lazybreaker',
  appName: 'Lazy Breaker',
  // Hasil `vite build`: Android membungkus build web yang sama dengan Web dan Windows.
  webDir: 'dist',
  plugins: {
    // Ikon status bar harus siluet putih; ikon aplikasi berwarna akan tampil sebagai kotak.
    LocalNotifications: { smallIcon: 'ic_stat_lb', iconColor: '#C2410C' },
  },
};

export default config;
