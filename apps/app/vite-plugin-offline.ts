import type { PluginOption } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Bagian bundle yang dibutuhkan untuk menelusuri ketergantungan antar berkas. */
interface ChunkInfo {
  type: string;
  fileName: string;
  isEntry?: boolean;
  facadeModuleId?: string | null;
  moduleIds?: string[];
  imports?: string[];
  viteMetadata?: { importedCss?: Set<string>; importedAssets?: Set<string> };
}

const fromPackage = (id: string) => id.includes('/node_modules/');

/**
 * Berkas yang dimuat kode kita sendiri: entry, semua halaman lazy, dan yang mereka impor.
 * Import dinamis milik paket (puluhan jenis diagram Mermaid, bahasa Excalidraw) dilewati supaya
 * kunjungan pertama di HP tidak mengunduh semuanya; berkas itu disimpan saat pertama dipakai.
 */
export function appFiles(
  bundle: Record<string, ChunkInfo>,
  dynamicImportsOf: (moduleId: string) => readonly string[],
): Set<string> {
  const chunks = Object.values(bundle).filter((file) => file.type === 'chunk');
  const wanted = new Set<string>();
  for (const chunk of chunks)
    for (const id of chunk.moduleIds ?? [])
      if (!fromPackage(id)) for (const target of dynamicImportsOf(id)) wanted.add(target);

  const files = new Set<string>();
  const visit = (fileName: string) => {
    const chunk = bundle[fileName];
    if (!chunk || files.has(fileName)) return;
    files.add(fileName);
    for (const css of chunk.viteMetadata?.importedCss ?? []) files.add(css);
    for (const asset of chunk.viteMetadata?.importedAssets ?? []) files.add(asset);
    for (const next of chunk.imports ?? []) visit(next);
  };
  for (const chunk of chunks)
    if (chunk.isEntry || (chunk.facadeModuleId && wanted.has(chunk.facadeModuleId)))
      visit(chunk.fileName);
  return files;
}

/** Web bisa dibuka tanpa internet (blueprint 10 §5). Didaftarkan dari `src/app/pwa.ts`. */
export function offlineWeb({ disabled }: { disabled: boolean }): PluginOption[] {
  let files = new Set<string>();
  return [
    {
      name: 'lb-offline-files',
      apply: 'build',
      generateBundle(_, bundle) {
        files = appFiles(bundle, (id) => this.getModuleInfo(id)?.dynamicallyImportedIds ?? []);
      },
    },
    VitePWA({
      disable: disabled,
      // Pengguna yang memutuskan kapan memuat ulang, supaya isian yang belum disimpan tidak hilang.
      registerType: 'prompt',
      injectRegister: false,
      // Manifest ditulis tangan di public/manifest.webmanifest.
      manifest: false,
      workbox: {
        globPatterns: ['index.html', 'favicon.svg', 'icons/icon-192.png', 'assets/**/*'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        manifestTransforms: [
          (entries) => ({
            manifest: entries.filter(
              (entry) => !entry.url.startsWith('assets/') || files.has(entry.url),
            ),
          }),
        ],
        // Nama berkas di assets/ sudah memuat hash isinya.
        dontCacheBustURLsMatching: /^assets\//,
        // `?v=` pada ikon hanya untuk memaksa browser mengambil gambar baru; berkasnya tetap sama.
        ignoreURLParametersMatching: [/^v$/, /^utm_/, /^fbclid$/],
        navigateFallback: '/index.html',
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // Ketukan notifikasi Chrome Android; satu scope hanya boleh punya satu service worker.
        importScripts: ['/notification-click.js'],
        runtimeCaching: [
          {
            // Hanya berkas aplikasi. Data Supabase tidak pernah lewat sini: datanya ada di IndexedDB.
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /^\/(assets|excalidraw-assets|pdfjs)\//.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'lb-app-files',
              expiration: { maxEntries: 300, purgeOnQuotaError: true },
              plugins: [
                {
                  // Vercel membalas index.html untuk berkas yang sudah tidak ada; jangan disimpan.
                  cacheWillUpdate: ({ response }) =>
                    Promise.resolve(
                      response.status === 200 &&
                        !(response.headers.get('content-type') ?? '').includes('text/html')
                        ? response
                        : null,
                    ),
                },
              ],
            },
          },
        ],
      },
    }),
  ];
}
