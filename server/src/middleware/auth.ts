import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Context, Next } from 'hono';
import { appConfig } from '../config/env';
import { db, getPostgresSql, resetPostgresSql } from '../db';
import { sessions, users } from '../db/schema';
import {
  getSupabaseUserDisplayName,
  isSuperAdminEmail,
  isSupabaseConfigured,
  supabaseGetUser,
  type SupabaseAuthUser,
} from '../services/supabase';

const TOKEN_PREFIX = 'v1.';
const REVOKED_TOKENS = new Set<string>();

function getTokenSecret(): string {
  const seed =
    process.env.AUTH_SESSION_SECRET ||
    appConfig.databaseUrl ||
    appConfig.supabase.anonKey ||
    'fregoro-studios-local-session-secret';
  return crypto.createHash('sha256').update(`starby-auth:${seed}`).digest('hex');
}

export interface SignedTokenPayload {
  email: string;
  role: string;
  name: string;
  phone: string;
  sub?: string | null;
  jti?: string;
  exp: number;
}

export function signAuthToken(payload: Omit<SignedTokenPayload, 'exp'>, ttlDays = 30): string {
  const body: SignedTokenPayload = {
    ...payload,
    email: payload.email.trim().toLowerCase(),
    jti: crypto.randomUUID().slice(0, 8),
    exp: Date.now() + ttlDays * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getTokenSecret()).update(encoded).digest('base64url');
  return `${TOKEN_PREFIX}${encoded}.${sig}`;
}

export function revokeAuthToken(token: string): void {
  if (token) REVOKED_TOKENS.add(token);
}

export function verifySignedAuthToken(token: string): SignedTokenPayload | null {
  if (!token || !token.startsWith(TOKEN_PREFIX) || REVOKED_TOKENS.has(token)) return null;
  const rest = token.slice(TOKEN_PREFIX.length);
  const dotIdx = rest.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = rest.slice(0, dotIdx);
  const sig = rest.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedTokenPayload;
    if (!parsed?.email || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface OAuthStatePayload {
  redirectTo: string;
  callbackOrigin: string;
  nonce: string;
  exp: number;
}

export function signOAuthState(payload: Omit<OAuthStatePayload, 'exp' | 'nonce'>): string {
  const body: OAuthStatePayload = {
    ...payload,
    nonce: crypto.randomUUID().slice(0, 12),
    exp: Date.now() + 10 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(`oauth:${encoded}`)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyOAuthState(state: string): OAuthStatePayload | null {
  if (!state) return null;
  const dotIdx = state.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = state.slice(0, dotIdx);
  const sig = state.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(`oauth:${encoded}`)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as OAuthStatePayload;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export interface AuthActor {
  id: number;
  supabaseId?: string | null;
  email: string;
  fullName: string;
  phone: string;
  role: string;
  isAdmin: boolean;
  isStaff: boolean;
  createdAt: Date;
}

export async function lookupSupabasePgProfile(
  email: string,
): Promise<{ id?: string; role?: string; name?: string; phone?: string } | null> {
  const sql = getPostgresSql();
  if (!sql) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const queryPromise = sql`
      SELECT id, role, "fullName" as name, phone
      FROM public."User"
      WHERE LOWER(email) = ${email.toLowerCase()}
      LIMIT 1
    `;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        resetPostgresSql();
        reject(new Error('lookupSupabasePgProfile timed out after 2500ms'));
      }, 2500);
    });
    const rows = await Promise.race([queryPromise, timeoutPromise]);
    const row = rows[0];
    if (!row) return null;
    return {
      id: typeof row.id === 'string' ? row.id : undefined,
      role: typeof row.role === 'string' ? row.role.toUpperCase() : undefined,
      name: typeof row.name === 'string' ? row.name : undefined,
      phone: typeof row.phone === 'string' ? row.phone : undefined,
    };
  } catch {
    resetPostgresSql();
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function formatAuthActor(
  u: {
    id: number;
    email: string;
    fullName: string;
    phone: string;
    role: string;
    createdAt: Date;
  },
  supabaseId?: string | null,
): AuthActor {
  const superAdmin = isSuperAdminEmail(u.email);
  const role = superAdmin ? 'ADMIN' : (u.role || 'CUSTOMER').toUpperCase();
  const isAdmin = superAdmin || role === 'ADMIN';
  return {
    ...u,
    supabaseId,
    role,
    isAdmin,
    isStaff: isAdmin || role === 'STAFF',
  };
}

export async function upsertLocalUserFromSupabase(
  supaUser: SupabaseAuthUser,
  rawPassword?: string,
) {
  const cleanEmail = (supaUser.email || '').trim().toLowerCase();
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, cleanEmail))
    .limit(1);

  const superAdmin = isSuperAdminEmail(cleanEmail);
  const pgProfile =
    !existing[0] || !superAdmin ? await lookupSupabasePgProfile(cleanEmail) : null;
  const appMetaRole =
    typeof supaUser.app_metadata?.role === 'string'
      ? supaUser.app_metadata.role.toUpperCase()
      : undefined;
  const resolvedRole = superAdmin
    ? 'ADMIN'
    : pgProfile?.role || appMetaRole || existing[0]?.role || 'CUSTOMER';

  const resolvedName =
    existing[0]?.fullName || pgProfile?.name || getSupabaseUserDisplayName(supaUser);
  const resolvedPhone = existing[0]?.phone || pgProfile?.phone || supaUser.phone || '';

  if (existing[0]) {
    const passwordHash = rawPassword ? await Bun.password.hash(rawPassword) : existing[0].passwordHash;
    const [updated] = await db
      .update(users)
      .set({
        role: resolvedRole,
        fullName: resolvedName,
        phone: resolvedPhone,
        passwordHash,
      })
      .where(eq(users.id, existing[0].id))
      .returning({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        phone: users.phone,
        role: users.role,
        createdAt: users.createdAt,
      });
    return { user: updated, supabaseId: pgProfile?.id || supaUser.id };
  }

  const passwordHash = await Bun.password.hash(rawPassword || crypto.randomUUID());
  const [created] = await db
    .insert(users)
    .values({
      email: cleanEmail,
      passwordHash,
      fullName: resolvedName,
      phone: resolvedPhone,
      role: resolvedRole,
    })
    .returning({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      phone: users.phone,
      role: users.role,
      createdAt: users.createdAt,
    });
  return { user: created, supabaseId: pgProfile?.id || supaUser.id };
}

export async function getActorFromRequest(authHeader?: string): Promise<AuthActor | null> {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const found = await db
    .select({
      session: sessions,
      user: {
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        phone: users.phone,
        role: users.role,
        createdAt: users.createdAt,
      },
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.token, token))
    .limit(1);

  if (found[0] && found[0].session.expiresAt >= new Date()) {
    const pgProfile = isSuperAdminEmail(found[0].user.email)
      ? null
      : await lookupSupabasePgProfile(found[0].user.email);
    const mergedUser = pgProfile?.role
      ? { ...found[0].user, role: pgProfile.role }
      : found[0].user;
    return formatAuthActor(mergedUser, pgProfile?.id ?? null);
  }

  // Stateless HMAC-signed token fallback so sessions survive container restarts/deploys
  const signedPayload = verifySignedAuthToken(token);
  if (signedPayload) {
    const synced = await upsertLocalUserFromSupabase({
      id: signedPayload.sub || `signed_${signedPayload.email}`,
      email: signedPayload.email,
      phone: signedPayload.phone || '',
      user_metadata: { full_name: signedPayload.name || '' },
      app_metadata: { role: signedPayload.role },
    });
    return formatAuthActor(synced.user, synced.supabaseId);
  }

  if (!isSupabaseConfigured()) return null;

  const supaUserRes = await supabaseGetUser(token);
  if (!supaUserRes.ok || !supaUserRes.data.email) return null;

  const synced = await upsertLocalUserFromSupabase(supaUserRes.data);
  return formatAuthActor(synced.user, synced.supabaseId);
}

export async function requireStaffMiddleware(c: Context, next: Next) {
  const actor = await getActorFromRequest(c.req.header('authorization'));
  if (!actor || !actor.isStaff) {
    return c.json({ ok: false, error: 'Unauthorized: Staff or Admin access required' }, 401);
  }
  c.set('actor' as never, actor as never);
  await next();
}
