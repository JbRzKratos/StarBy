export interface SupabaseConfig {
  url: string;
  anonKey: string;
  serviceRoleKey?: string;
}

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

const DEFAULT_SUPERADMIN_EMAILS = ['gokul30sep@gmail.com'];

function envString(env: object, key: string): string {
  const val = (env as Record<string, unknown>)[key];
  return typeof val === 'string' ? val.trim() : '';
}

/**
 * Resolves Supabase REST configuration from common Astro, Next.js, or server env vars.
 */
export function resolveSupabaseConfig(
  env: object,
): SupabaseConfig | null {
  const url = (
    envString(env, 'SUPABASE_URL') ||
    envString(env, 'PUBLIC_SUPABASE_URL') ||
    envString(env, 'NEXT_PUBLIC_SUPABASE_URL')
  ).replace(/\/+$/, '');
  const anonKey =
    envString(env, 'SUPABASE_ANON_KEY') ||
    envString(env, 'PUBLIC_SUPABASE_ANON_KEY') ||
    envString(env, 'NEXT_PUBLIC_SUPABASE_ANON_KEY');
  const serviceRoleKey = envString(env, 'SUPABASE_SERVICE_ROLE_KEY') || undefined;

  if (!url || !anonKey) return null;
  return { url, anonKey, serviceRoleKey };
}

/**
 * Checks whether the provided email belongs to a configured super-admin account.
 */
export function isSuperAdminEmail(email?: string | null, extraCsv?: string): boolean {
  if (!email) return false;
  const set = new Set(DEFAULT_SUPERADMIN_EMAILS);
  if (extraCsv) {
    for (const part of extraCsv.split(',')) {
      const normalized = part.trim().toLowerCase();
      if (normalized) set.add(normalized);
    }
  }
  return set.has(email.trim().toLowerCase());
}

/**
 * Extracts a normalized display name from a Supabase auth user object.
 */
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
  cfg: SupabaseConfig,
  path: string,
  init: RequestInit & { bearerToken?: string },
): Promise<SupabaseAuthResult<T>> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      apikey: cfg.anonKey,
      ...(init.bearerToken ? { Authorization: `Bearer ${init.bearerToken}` } : {}),
    };
    const res = await fetch(`${cfg.url}${path}`, {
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

export async function supabaseSignInWithPassword(
  cfg: SupabaseConfig,
  email: string,
  password: string,
): Promise<
  SupabaseAuthResult<{ access_token: string; refresh_token?: string; expires_in?: number; user: SupabaseAuthUser }>
> {
  return callSupabaseAuth(cfg, '/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function supabaseSignUp(
  cfg: SupabaseConfig,
  payload: { email: string; password: string; fullName?: string; phone?: string },
): Promise<
  SupabaseAuthResult<{ access_token?: string; user?: SupabaseAuthUser | null; id?: string; email?: string }>
> {
  return callSupabaseAuth(cfg, '/auth/v1/signup', {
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

export async function supabaseGetUser(
  cfg: SupabaseConfig,
  accessToken: string,
): Promise<SupabaseAuthResult<SupabaseAuthUser>> {
  return callSupabaseAuth(cfg, '/auth/v1/user', {
    method: 'GET',
    bearerToken: accessToken,
  });
}

export async function supabaseRecoverPassword(
  cfg: SupabaseConfig,
  email: string,
  redirectTo?: string,
): Promise<SupabaseAuthResult<Record<string, unknown>>> {
  return callSupabaseAuth(cfg, '/auth/v1/recover', {
    method: 'POST',
    body: JSON.stringify({
      email,
      ...(redirectTo ? { redirect_to: redirectTo } : {}),
    }),
  });
}

export async function supabaseUpdatePassword(
  cfg: SupabaseConfig,
  accessToken: string,
  password: string,
): Promise<SupabaseAuthResult<SupabaseAuthUser>> {
  return callSupabaseAuth(cfg, '/auth/v1/user', {
    method: 'PUT',
    bearerToken: accessToken,
    body: JSON.stringify({ password }),
  });
}

export async function supabaseSignOut(cfg: SupabaseConfig, accessToken: string): Promise<void> {
  await callSupabaseAuth(cfg, '/auth/v1/logout', {
    method: 'POST',
    bearerToken: accessToken,
  }).catch(() => {});
}
