// Penyimpanan aman sesi auth
export interface SecureStoragePort {
  get(k: string): Promise<string | null>;
  set(k: string, v: string): Promise<void>;
  remove(k: string): Promise<void>;
}
