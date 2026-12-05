import { edgeJson, type EdgePagesContext } from './edge-r2-proxy';
import {
  getSupabaseUserDisplayName,
  isSuperAdminEmail,
  resolveSupabaseConfig,
  supabaseGetUser,
  supabaseRecoverPassword,
  supabaseSignInWithPassword,
  supabaseSignOut,
  supabaseSignUp,
  type SupabaseAuthUser,
} from './supabase-rest';

function buildEdgeUser(supaUser: SupabaseAuthUser, extraAdmins?: string) {
  const email = (supaUser.email || '').trim().toLowerCase();
  const superAdmin = isSuperAdminEmail(email, extraAdmins);
  const appMetaRole =
    typeof supaUser.app_metadata?.role === 'string'
      ? supaUser.app_metadata.role.toUpperCase()
      : '';
  const role = superAdmin ? 'ADMIN' : appMetaRole || 'CUSTOMER';
  const isAdmin = superAdmin || role === 'ADMIN';

  return {
    id: supaUser.id,
    email,
    fullName: getSupabaseUserDisplayName(supaUser),
    phone: supaUser.phone || '',
    role,
    isAdmin,
    isStaff: isAdmin || role === 'STAFF',
  };
}

function getBearerToken(request: Request): string {
  const auth = request.headers.get('authorization') || '';
  if (!auth.startsWith('Bearer ')) return '';
  return auth.slice(7).trim();
}

export async function resolveEdgeAdminActor(context: EdgePagesContext) {
  const cfg = resolveSupabaseConfig(context.env);
  if (!cfg) return null;
  const token = getBearerToken(context.request);
  if (!token) return null;
  const res = await supabaseGetUser(cfg, token);
  if (!res.ok || !res.data.email) return null;
  const user = buildEdgeUser(res.data, context.env.SUPERADMIN_EMAILS);
  return user.isStaff ? user : null;
}

function missingSupabaseConfigResponse(env: object): Response {
  const keys = Object.keys(env).filter((k) => k !== 'ASSETS');
  return edgeJson(
    {
      ok: false,
      error: `Supabase Auth is not configured for static edge deployment. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or API_URL) in Cloudflare Pages Settings -> Variables and Secrets (for both Production and Preview), then click Retry deployment. Visible runtime keys: [${keys.join(', ') || 'none'}].`,
    },
    503,
  );
}

/**
 * Handles `/api/auth/*` and `/api/admin/me` requests via Supabase Auth REST API
 * when Cloudflare Pages is deployed without a dedicated backend API_URL.
 */
export async function handleEdgeSupabaseAuth(
  context: EdgePagesContext,
  path: string,
  method: string,
): Promise<Response | null> {
  const isAuthPath = path.startsWith('auth/') || path === 'admin/me';
  if (!isAuthPath) return null;

  const cfg = resolveSupabaseConfig(context.env);
  if (!cfg) {
    if (path === 'auth/me' && method === 'GET') {
      return edgeJson({ ok: true, user: null });
    }
    if (path === 'auth/logout' && method === 'POST') {
      return edgeJson({ ok: true });
    }
    return missingSupabaseConfigResponse(context.env);
  }

  if (path === 'auth/login' && method === 'POST') {
    const body = (await context.request.json().catch(() => null)) as {
      email?: string;
      password?: string;
    } | null;
    const email = (body?.email || '').trim().toLowerCase();
    const password = body?.password || '';
    if (!email || !password) {
      return edgeJson({ ok: false, error: 'Email and password are required.' }, 400);
    }

    const res = await supabaseSignInWithPassword(cfg, email, password);
    if (!res.ok) {
      if (res.status >= 500) {
        return edgeJson({ ok: false, error: res.error }, 502);
      }
      if (/email not confirmed/i.test(res.error)) {
        return edgeJson(
          { ok: false, error: 'Please confirm your email address before signing in.' },
          401,
        );
      }
      return edgeJson({ ok: false, error: 'Invalid email or password.' }, 401);
    }

    return edgeJson({
      ok: true,
      token: res.data.access_token,
      user: buildEdgeUser(res.data.user, context.env.SUPERADMIN_EMAILS),
    });
  }

  if (path === 'auth/signup' && method === 'POST') {
    const body = (await context.request.json().catch(() => null)) as {
      email?: string;
      password?: string;
      fullName?: string;
      phone?: string;
    } | null;
    const email = (body?.email || '').trim().toLowerCase();
    const password = body?.password || '';
    if (!email || password.length < 6) {
      return edgeJson(
        { ok: false, error: 'Valid email and password (minimum 6 characters) are required.' },
        400,
      );
    }

    const res = await supabaseSignUp(cfg, {
      email,
      password,
      fullName: (body?.fullName || '').trim(),
      phone: (body?.phone || '').trim(),
    });
    if (!res.ok) {
      const status = res.status >= 500 ? 502 : /already/i.test(res.error) ? 409 : 400;
      return edgeJson({ ok: false, error: res.error }, status);
    }

    const supaUser: SupabaseAuthUser = res.data.user || {
      id: res.data.id || '',
      email,
      user_metadata: { full_name: (body?.fullName || '').trim() },
    };

    return edgeJson(
      {
        ok: true,
        token: res.data.access_token || '',
        user: buildEdgeUser(supaUser, context.env.SUPERADMIN_EMAILS),
      },
      201,
    );
  }

  if (path === 'auth/logout' && method === 'POST') {
    const token = getBearerToken(context.request);
    if (token) await supabaseSignOut(cfg, token);
    return edgeJson({ ok: true });
  }

  if (path === 'auth/forgot-password' && method === 'POST') {
    const body = (await context.request.json().catch(() => null)) as { email?: string } | null;
    const email = (body?.email || '').trim().toLowerCase();
    if (!email) {
      return edgeJson({ ok: false, error: 'Valid email is required.' }, 400);
    }
    const origin = new URL(context.request.url).origin;
    await supabaseRecoverPassword(cfg, email, `${origin}/reset-password`).catch(() => {});
    return edgeJson({
      ok: true,
      message: `If an account exists for ${email}, password reset instructions have been sent.`,
    });
  }

  if (path === 'auth/me' && method === 'GET') {
    const token = getBearerToken(context.request);
    if (!token) return edgeJson({ ok: true, user: null });
    const res = await supabaseGetUser(cfg, token);
    if (!res.ok || !res.data.email) return edgeJson({ ok: true, user: null });
    return edgeJson({
      ok: true,
      user: buildEdgeUser(res.data, context.env.SUPERADMIN_EMAILS),
    });
  }

  if (path === 'admin/me' && method === 'GET') {
    const token = getBearerToken(context.request);
    if (!token) return edgeJson({ ok: false, error: 'Unauthorized' }, 401);
    const res = await supabaseGetUser(cfg, token);
    if (!res.ok || !res.data.email) return edgeJson({ ok: false, error: 'Unauthorized' }, 401);
    const user = buildEdgeUser(res.data, context.env.SUPERADMIN_EMAILS);
    if (!user.isStaff) return edgeJson({ ok: false, error: 'Forbidden' }, 403);
    return edgeJson({ ok: true, user });
  }

  return null;
}
