import type { LbSupabaseClient } from '@lazy-breaker/db';

export interface Session {
  userId: string;
  email: string | null;
}

export type AuthErrorReason =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'email_taken'
  | 'weak_password'
  | 'same_password'
  | 'disabled'
  | 'rate_limited'
  | 'network'
  | 'unknown';

export type AuthResult = { ok: true } | { ok: false; reason: AuthErrorReason };
export type SignUpResult =
  { ok: true; needsConfirmation: boolean } | { ok: false; reason: AuthErrorReason };

/**
 * Kontrak autentikasi (mirip contract Guard di Laravel): aplikasi hanya mengenal antarmuka ini,
 * implementasinya Supabase di produksi dan versi palsu di tes.
 */
export interface AuthService {
  /** `undefined` = sesi tersimpan masih dibaca; `null` = belum masuk. */
  current(): Session | null | undefined;
  subscribe(listener: () => void): () => void;
  signIn(email: string, password: string): Promise<AuthResult>;
  signUp(input: { email: string; password: string; displayName: string }): Promise<SignUpResult>;
  requestPasswordReset(email: string): Promise<AuthResult>;
  updatePassword(password: string): Promise<AuthResult>;
  /** Kirim ulang email aktivasi untuk pendaftaran yang belum dikonfirmasi. */
  resendConfirmation(email: string): Promise<AuthResult>;
  /** Email baru berlaku setelah tautan konfirmasinya dibuka. */
  updateEmail(email: string): Promise<AuthResult>;
  signOut(): Promise<void>;
}

interface SupabaseAuthError {
  code?: string;
  name?: string;
  status?: number;
}

export function mapAuthError(error: SupabaseAuthError): AuthErrorReason {
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) return 'network';
  switch (error.code) {
    case 'invalid_credentials':
      return 'invalid_credentials';
    case 'email_not_confirmed':
      return 'email_not_confirmed';
    // Dinonaktifkan admin (About #283).
    case 'user_banned':
      return 'disabled';
    case 'user_already_exists':
    case 'email_exists':
      return 'email_taken';
    case 'weak_password':
      return 'weak_password';
    case 'same_password':
      return 'same_password';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'rate_limited';
    default:
      return 'unknown';
  }
}

export function createSupabaseAuthService(
  client: LbSupabaseClient,
  redirectBase: () => string = () => window.location.origin,
): AuthService {
  let session: Session | null | undefined;
  const listeners = new Set<() => void>();
  const set = (next: Session | null) => {
    const same = session?.userId === next?.userId && session?.email === next?.email;
    if (same && session !== undefined) return;
    session = next;
    for (const l of listeners) l();
  };

  // INITIAL_SESSION dikirim sekali setelah sesi tersimpan selesai dibaca.
  client.auth.onAuthStateChange((_event, s) => {
    set(s ? { userId: s.user.id, email: s.user.email ?? null } : null);
  });

  const fail = (error: SupabaseAuthError) => ({ ok: false as const, reason: mapAuthError(error) });

  return {
    current: () => session,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async signIn(email, password) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      return error ? fail(error) : { ok: true };
    },
    async signUp({ email, password, displayName }) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName },
          emailRedirectTo: `${redirectBase()}/auth/sign-in`,
        },
      });
      if (error) return fail(error);
      // Supabase sengaja tidak memberi error untuk email yang sudah terdaftar (anti enumerasi);
      // tandanya: user tanpa identitas.
      if (data.user && data.user.identities?.length === 0)
        return { ok: false, reason: 'email_taken' };
      return { ok: true, needsConfirmation: data.session === null };
    },
    async requestPasswordReset(email) {
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: `${redirectBase()}/auth/reset`,
      });
      return error ? fail(error) : { ok: true };
    },
    async updatePassword(password) {
      const { error } = await client.auth.updateUser({ password });
      return error ? fail(error) : { ok: true };
    },
    async resendConfirmation(email) {
      const { error } = await client.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: `${redirectBase()}/auth/sign-in` },
      });
      return error ? fail(error) : { ok: true };
    },
    async updateEmail(email) {
      const { error } = await client.auth.updateUser(
        { email },
        { emailRedirectTo: `${redirectBase()}/settings` },
      );
      return error ? fail(error) : { ok: true };
    },
    async signOut() {
      // scope 'local': tetap berhasil walau offline; token di server kedaluwarsa sendiri.
      await client.auth.signOut({ scope: 'local' });
      set(null);
    },
  };
}
