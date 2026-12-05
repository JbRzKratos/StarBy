import { api, getAuthToken, getRuntimeApiBase, setAuthToken } from '@/lib/api';

type ShimUser = {
  id: string;
  email: string;
  app_metadata: Record<string, unknown>;
  user_metadata: Record<string, unknown>;
  aud: string;
  created_at: string;
};

function toShimUser(u: { id: string | number; email: string; fullName?: string }): ShimUser {
  return {
    id: String(u.id),
    email: u.email,
    app_metadata: {},
    user_metadata: u.fullName ? { full_name: u.fullName } : {},
    aud: 'authenticated',
    created_at: '',
  };
}

type AuthCallback = (
  event: string,
  session: { access_token?: string; expires_at?: number; user: ShimUser } | null,
) => void;

export function createClient() {
  return {
    auth: {
      async getUser() {
        const token = getAuthToken();
        if (!token) return { data: { user: null }, error: null };
        try {
          const res = await api.getMe();
          if (res?.user) {
            return {
              data: {
                user: toShimUser(res.user),
              },
              error: null,
            };
          }
        } catch {}
        return { data: { user: null }, error: null };
      },
      async getSession() {
        const token = getAuthToken();
        if (!token) return { data: { session: null }, error: null };
        const { data } = await this.getUser();
        if (!data.user) return { data: { session: null }, error: null };
        return {
          data: {
            session: {
              access_token: token,
              expires_at: Math.floor(Date.now() / 1000) + 3600,
              user: data.user,
            },
          },
          error: null,
        };
      },
      async refreshSession() {
        return this.getSession();
      },
      async signInWithPassword({ email, password }: { email: string; password: string }) {
        try {
          const res = await api.login({ email, password });
          const user = toShimUser(res.user);
          return {
            data: {
              user,
              session: { access_token: res.token, user },
            },
            error: null,
          };
        } catch (err) {
          return {
            data: { user: null, session: null },
            error: { message: err instanceof Error ? err.message : 'Invalid login credentials' },
          };
        }
      },
      async signUp({
        email,
        password,
        options,
      }: {
        email: string;
        password: string;
        options?: { data?: { full_name?: string; phone?: string }; emailRedirectTo?: string };
      }) {
        try {
          const res = await api.signup({
            email,
            password,
            fullName: options?.data?.full_name || '',
            phone: options?.data?.phone || '',
          });
          const user = toShimUser(res.user);
          return {
            data: {
              user,
              session: { access_token: res.token, user },
            },
            error: null,
          };
        } catch (err) {
          return {
            data: { user: null, session: null },
            error: { message: err instanceof Error ? err.message : 'Signup failed' },
          };
        }
      },
      async signInWithOAuth() {
        return {
          data: null,
          error: { message: 'Use email/password login in local backend mode.' },
        };
      },
      async resetPasswordForEmail(email: string, _options?: { redirectTo?: string }) {
        const res = await fetch(`${getRuntimeApiBase()}/api/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        }).catch(() => null);
        if (!res || !res.ok) return { error: { message: 'Could not send reset email' } };
        return { error: null };
      },
      async updateUser({ password }: { password?: string }) {
        if (!password) return { error: null };
        const res = await fetch(`${getRuntimeApiBase()}/api/auth/reset-password`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : {}),
          },
          body: JSON.stringify({ newPassword: password }),
        }).catch(() => null);
        if (!res || !res.ok) return { error: { message: 'Could not update password' } };
        return { error: null };
      },
      async signOut() {
        await api.logout().catch(() => {});
        setAuthToken(null);
        return { error: null };
      },
      onAuthStateChange(cb: AuthCallback) {
        const handler = async () => {
          const { data } = await this.getSession();
          cb(data.session ? 'SIGNED_IN' : 'SIGNED_OUT', data.session);
        };
        if (typeof window !== 'undefined') {
          window.addEventListener('fregoro:auth-updated', handler);
        }
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                if (typeof window !== 'undefined') {
                  window.removeEventListener('fregoro:auth-updated', handler);
                }
              },
            },
          },
        };
      },
    },
  };
}
