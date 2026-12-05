import { eq } from 'drizzle-orm';
import type { Context, Next } from 'hono';
import { db, getPostgresSql } from '../db';
import { sessions, users } from '../db/schema';
import {
  getSupabaseUserDisplayName,
  isSuperAdminEmail,
  isSupabaseConfigured,
  supabaseGetUser,
  type SupabaseAuthUser,
} from '../services/supabase';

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
  try {
    const rows = await sql`
      SELECT id, role, "fullName" as name, phone
      FROM public."User"
      WHERE LOWER(email) = ${email.toLowerCase()}
      LIMIT 1
    `;
    const row = rows[0];
    if (!row) return null;
    return {
      id: typeof row.id === 'string' ? row.id : undefined,
      role: typeof row.role === 'string' ? row.role.toUpperCase() : undefined,
      name: typeof row.name === 'string' ? row.name : undefined,
      phone: typeof row.phone === 'string' ? row.phone : undefined,
    };
  } catch {
    return null;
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
    const pgProfile = await lookupSupabasePgProfile(found[0].user.email);
    const mergedUser = pgProfile?.role
      ? { ...found[0].user, role: pgProfile.role }
      : found[0].user;
    return formatAuthActor(mergedUser, pgProfile?.id ?? null);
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
