declare global {
  interface Window {
    EXCALIDRAW_ASSET_PATH?: string | string[];
  }
}

// Font Excalidraw disajikan dari aplikasi sendiri (vite-plugin-package-assets), bukan CDN,
// supaya tetap tampil saat offline (06 §2). Dipasang sebelum Excalidraw dimuat, baik oleh
// editor maupun oleh pembuat thumbnail di halaman daftar.
window.EXCALIDRAW_ASSET_PATH = new URL(
  `${import.meta.env.BASE_URL}excalidraw-assets/`,
  window.location.origin,
).href;

export {};
