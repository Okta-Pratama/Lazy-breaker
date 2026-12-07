/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_APP_VERSION?: string;
  /** Tautan unduhan di landing page; kosong = "Segera hadir". */
  readonly VITE_DOWNLOAD_ANDROID_URL?: string;
  readonly VITE_DOWNLOAD_WINDOWS_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
