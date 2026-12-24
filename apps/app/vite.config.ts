import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };
import { offlineWeb } from './vite-plugin-offline.ts';
import { excalidrawAssets, pdfjsAssets } from './vite-plugin-package-assets.ts';
import { tauriCspCheck } from './vite-plugin-tauri-csp.ts';

// Tauri dev membuka devUrl ini, jadi port harus tetap (strictPort).
const host = process.env.TAURI_DEV_HOST;

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    pdfjsAssets(),
    excalidrawAssets(),
    tauriCspCheck({
      enabled: process.env.VITE_CSP_CHECK === '1',
      configPath: fileURLToPath(new URL('./src-tauri/tauri.conf.json', import.meta.url)),
      supabaseUrl: process.env.VITE_SUPABASE_URL,
    }),
    // Cek CSP meniru jendela Tauri, yang tidak memakai service worker.
    offlineWeb({ disabled: process.env.VITE_CSP_CHECK === '1' }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(pkg.version) },
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    host: host || false,
    watch: { ignored: ['**/src-tauri/**', '**/android/**'] },
  },
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  build: {
    // WebView Android 7+/Windows WebView2 mendukung ES2022.
    target: 'es2022',
  },
});
