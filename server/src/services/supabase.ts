import { appConfig } from '../config/env';

export interface SupabaseAuthUser {
  id: string;
  email?: string;
  phone?: string;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
}

export type SupabaseAuthResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

export function isSupabaseConfigured(): boolean {
  return Boolean(appConfig.supabase.url && appConfig.supabase.anonKey);
}

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return appConfig.superAdminEmails.includes(email.trim().toLowerCase());
}

export function getSupabaseUserDisplayName(user: SupabaseAuthUser): string {
  const meta = user.user_metadata || {};
  const raw =
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.fullName === 'string' && meta.fullName) ||
    (typeof meta.name === 'string' && meta.name) ||
    '';
  if (raw.trim()) return raw.trim();
  if (user.email) return user.email.split('@')[0] || 'User';
  return 'User';
}

function extractSupabaseError(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object') {
    const p = payload as Record<string, unknown>;
    const raw =
      (typeof p.error_description === 'string' && p.error_description) ||
      (typeof p.msg === 'string' && p.msg) ||
      (typeof p.message === 'string' && p.message) ||
      (typeof p.error === 'string' && p.error) ||
      '';
    if (raw.trim()) return raw.trim();
  }
  return fallback;
}

async function callSupabaseAuth<T>(
  path: string,
  init: RequestInit & { bearerToken?: string },
): Promise<SupabaseAuthResult<T>> {
  const { url, anonKey } = appConfig.supabase;
  if (!url || !anonKey) {
    return { ok: false, status: 503, error: 'Supabase Auth is not configured on backend.' };
  }

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      apikey: anonKey,
      ...(init.bearerToken ? { Authorization: `Bearer ${init.bearerToken}` } : {}),
    };
    const res = await fetch(`${url}${path}`, {
      method: init.method || 'GET',
      headers,
      body: init.body,
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status || 400,
        error: extractSupabaseError(payload, `Supabase auth failed (${res.status})`),
      };
    }
    return { ok: true, data: payload as T };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: err instanceof Error ? err.message : 'Unable to reach Supabase auth service',
    };
  }
}

export function supabaseSignInWithPassword(email: string, password: string) {
  return callSupabaseAuth<{
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    user: SupabaseAuthUser;
  }>('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function supabaseSignUp(payload: {
  email: string;
  password: string;
  fullName?: string;
  phone?: string;
}) {
  return callSupabaseAuth<{
    access_token?: string;
    user?: SupabaseAuthUser | null;
    id?: string;
    email?: string;
  }>('/auth/v1/signup', {
    method: 'POST',
    body: JSON.stringify({
      email: payload.email,
      password: payload.password,
      data: {
        full_name: payload.fullName || undefined,
        fullName: payload.fullName || undefined,
        phone: payload.phone || undefined,
      },
    }),
  });
}

export function supabaseGetUser(accessToken: string) {
  return callSupabaseAuth<SupabaseAuthUser>('/auth/v1/user', {
    method: 'GET',
    bearerToken: accessToken,
  });
}

export function supabaseRecoverPassword(email: string, redirectTo?: string) {
  return callSupabaseAuth<Record<string, unknown>>('/auth/v1/recover', {
    method: 'POST',
    body: JSON.stringify({
      email,
      ...(redirectTo ? { redirect_to: redirectTo } : {}),
    }),
  });
}

export async function supabaseSignOut(accessToken: string): Promise<void> {
  await callSupabaseAuth('/auth/v1/logout', {
    method: 'POST',
    bearerToken: accessToken,
  }).catch(() => {});
}
