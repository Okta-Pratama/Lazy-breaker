/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_APP_VERSION?: string;
  /** Tautan unduhan di landing page; kosong = "Segera hadir". */
  readonly VITE_DOWNLOAD_ANDROID_URL?: string;
  readonly VITE_DOWNLOAD_WINDOWS_URL?: string;
  /** Alamat email bantuan di halaman Bantuan; kosong = hanya tautan GitHub. */
  readonly VITE_SUPPORT_EMAIL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
