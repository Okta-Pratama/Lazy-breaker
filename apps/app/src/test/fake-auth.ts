import type { AuthResult, AuthService, Session, SignUpResult } from '@/app/data/auth-service';

interface FakeUser {
  id: string;
  password: string;
  confirmed: boolean;
}

/** AuthService di memori untuk tes. */
export class FakeAuth implements AuthService {
  readonly users = new Map<string, FakeUser>();
  readonly calls: string[] = [];
  private session: Session | null | undefined;
  private readonly listeners = new Set<() => void>();
  networkDown = false;

  constructor(initial: Session | null | undefined = null) {
    this.session = initial;
  }

  current(): Session | null | undefined {
    return this.session;
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  setSession(session: Session | null): void {
    this.session = session;
    for (const l of this.listeners) l();
  }

  signIn(email: string, password: string): Promise<AuthResult> {
    this.calls.push(`signIn:${email}`);
    if (this.networkDown) return Promise.resolve({ ok: false, reason: 'network' });
    const user = this.users.get(email);
    if (user?.password !== password) {
      return Promise.resolve({ ok: false, reason: 'invalid_credentials' });
    }
    if (!user.confirmed) return Promise.resolve({ ok: false, reason: 'email_not_confirmed' });
    this.setSession({ userId: user.id, email });
    return Promise.resolve({ ok: true });
  }

  signUp(input: { email: string; password: string; displayName: string }): Promise<SignUpResult> {
    this.calls.push(`signUp:${input.email}:${input.displayName}`);
    if (this.users.has(input.email)) return Promise.resolve({ ok: false, reason: 'email_taken' });
    this.users.set(input.email, {
      id: '33333333-3333-4333-8333-333333333333',
      password: input.password,
      confirmed: false,
    });
    return Promise.resolve({ ok: true, needsConfirmation: true });
  }

  resendConfirmation(email: string): Promise<AuthResult> {
    this.calls.push(`resend:${email}`);
    return Promise.resolve({ ok: true });
  }
  updateEmail(email: string): Promise<AuthResult> {
    this.calls.push(`updateEmail:${email}`);
    return Promise.resolve({ ok: true });
  }
  requestPasswordReset(email: string): Promise<AuthResult> {
    this.calls.push(`reset:${email}`);
    return Promise.resolve({ ok: true });
  }

  updatePassword(password: string): Promise<AuthResult> {
    this.calls.push(`updatePassword:${String(password.length)}`);
    return Promise.resolve({ ok: true });
  }

  signOut(): Promise<void> {
    this.calls.push('signOut');
    this.setSession(null);
    return Promise.resolve();
  }
}
