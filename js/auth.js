import { createClient } from '@supabase/supabase-js';

export function createSupabaseClient(url, anonKey) {
  if (!url && !anonKey) return null;
  if (!url || !anonKey) {
    throw new Error('Both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be configured.');
  }

  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  });
}

export function createAuthService(client, configurationError = '') {
  const configurationMessage = configurationError || 'Authentication is not configured. Add the Supabase environment variables.';
  const requireClient = () => {
    if (!client) throw new Error(configurationMessage);
  };

  return {
    isConfigured: Boolean(client),
    configurationMessage,

    async signUp({ email, password, name }) {
      requireClient();
      return client.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
          emailRedirectTo: window.location.origin
        }
      });
    },

    async signIn({ email, password }) {
      requireClient();
      return client.auth.signInWithPassword({ email, password });
    },

    async signInWithGoogle() {
      requireClient();
      return client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin }
      });
    },

    async signOut() {
      requireClient();
      return client.auth.signOut();
    },

    async getSession() {
      if (!client) return { data: { session: null }, error: null };
      return client.auth.getSession();
    },

    onAuthStateChange(callback) {
      if (!client) return { unsubscribe() {} };
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        callback(session?.user ?? null);
      });
      return data.subscription;
    }
  };
}
