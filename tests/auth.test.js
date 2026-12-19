import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAuthService } from '../js/auth.js';

describe('Supabase authentication service', () => {
  let client;
  let auth;

  beforeEach(() => {
    globalThis.window = { location: { origin: 'https://example.test' } };
    client = {
      auth: {
        signUp: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' }, session: null }, error: null }),
        signInWithPassword: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' }, session: {} }, error: null }),
        signInWithOAuth: vi.fn().mockResolvedValue({ data: { url: 'https://accounts.google.com' }, error: null }),
        signOut: vi.fn().mockResolvedValue({ error: null }),
        getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
        onAuthStateChange: vi.fn((callback) => ({
          data: { subscription: { unsubscribe: vi.fn(), notify: callback } }
        }))
      }
    };
    auth = createAuthService(client);
  });

  it('registers a user with profile name and confirmation redirect', async () => {
    await auth.signUp({ email: 'person@example.com', password: 'a-secure-password', name: 'Person Name' });
    expect(client.auth.signUp).toHaveBeenCalledWith({
      email: 'person@example.com',
      password: 'a-secure-password',
      options: {
        data: { full_name: 'Person Name' },
        emailRedirectTo: 'https://example.test'
      }
    });
  });

  it('uses Supabase password authentication for login', async () => {
    await auth.signIn({ email: 'person@example.com', password: 'a-secure-password' });
    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'person@example.com',
      password: 'a-secure-password'
    });
  });

  it('starts Google OAuth through Supabase', async () => {
    await auth.signInWithGoogle();
    expect(client.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: 'https://example.test' }
    });
  });

  it('delegates sign out and session restoration', async () => {
    await auth.signOut();
    await auth.getSession();
    expect(client.auth.signOut).toHaveBeenCalledOnce();
    expect(client.auth.getSession).toHaveBeenCalledOnce();
  });

  it('returns Supabase sign-out errors to the caller', async () => {
    const error = new Error('Session could not be revoked');
    client.auth.signOut.mockResolvedValue({ error });
    await expect(auth.signOut()).resolves.toEqual({ error });
  });

  it('notifies subscribers with the authenticated user or null', () => {
    const callback = vi.fn();
    auth.onAuthStateChange(callback);
    const listener = client.auth.onAuthStateChange.mock.calls[0][0];
    listener('SIGNED_IN', { user: { id: 'user-1' } });
    listener('SIGNED_OUT', null);
    expect(callback).toHaveBeenNthCalledWith(1, { id: 'user-1' });
    expect(callback).toHaveBeenNthCalledWith(2, null);
  });

  it('reports when an auth service is not configured', async () => {
    const unconfigured = createAuthService(null);
    expect(unconfigured.isConfigured).toBe(false);
    await expect(unconfigured.signIn({ email: 'person@example.com', password: 'password' }))
      .rejects.toThrow('Authentication is not configured');
  });
});
