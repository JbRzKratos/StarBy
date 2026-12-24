import crypto from 'node:crypto';
import { getPostgresSql, resetPostgresSql } from '../db';
import { getSupabaseUserDisplayName, isSuperAdminEmail, type SupabaseAuthUser } from './supabase';

export interface PgAuthRecord {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: string;
  passwordHash: string | null;
  legacySupabasePasswordHash: string | null;
  createdAt: Date;
}

let schemaReadyPromise: Promise<void> | null = null;

export async function ensurePgAuthSchema(): Promise<boolean> {
  const sql = getPostgresSql();
  if (!sql) return false;
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      try {
        await sql`ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "passwordHash" TEXT`;
        await sql`ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "visitCount" INTEGER DEFAULT 0 NOT NULL`;
        await sql`ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "loginCount" INTEGER DEFAULT 0 NOT NULL`;
        await sql`ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "lastVisitedAt" TIMESTAMP`;
        await sql`ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP`;
        await sql`ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "authProvider" TEXT DEFAULT 'email'`;
        await sql`
          CREATE TABLE IF NOT EXISTS public."PasswordResetToken" (
            id SERIAL PRIMARY KEY,
            "userId" TEXT NOT NULL,
            email TEXT NOT NULL,
            token TEXT NOT NULL UNIQUE,
            "expiresAt" TIMESTAMP NOT NULL,
            "usedAt" TIMESTAMP,
            "createdAt" TIMESTAMP DEFAULT NOW() NOT NULL
          )
        `;
      } catch (err) {
        schemaReadyPromise = null;
        resetPostgresSql();
        console.warn('[AuthStore] Could not ensure Postgres auth schema:', err);
        throw err;
      }
    })();
  }
  try {
    await schemaReadyPromise;
    return true;
  } catch {
    return false;
  }
}

export async function findPgAuthAccount(email: string): Promise<PgAuthRecord | null> {
  const cleanEmail = email.trim().toLowerCase();
  const ready = await ensurePgAuthSchema();
  const sql = getPostgresSql();
  if (!ready || !sql) return null;

  try {
    const [pubRows, authRows] = await Promise.all([
      sql`
        SELECT id, email, "fullName", phone, role::text AS role, "passwordHash", "createdAt"
        FROM public."User"
        WHERE LOWER(email) = ${cleanEmail}
        LIMIT 1
      `,
      sql`
        SELECT id::text AS id, email, encrypted_password, raw_user_meta_data, phone, created_at
        FROM auth.users
        WHERE LOWER(email) = ${cleanEmail}
        LIMIT 1
      `.catch(() => [] as Array<Record<string, any>>),
    ]);

    const pub = pubRows[0] as Record<string, any> | undefined;
    const authU = authRows[0] as Record<string, any> | undefined;

    if (!pub && !authU) return null;

    const meta =
      authU?.raw_user_meta_data && typeof authU.raw_user_meta_data === 'object'
        ? (authU.raw_user_meta_data as Record<string, unknown>)
        : {};
    const authName = getSupabaseUserDisplayName({
      id: String(authU?.id || ''),
      email: cleanEmail,
      user_metadata: meta,
    } as SupabaseAuthUser);

    return {
      id: String(pub?.id || authU?.id),
      email: cleanEmail,
      fullName: String(pub?.fullName || (authName !== 'User' ? authName : '') || ''),
      phone: String(pub?.phone || authU?.phone || ''),
      role: isSuperAdminEmail(cleanEmail)
        ? 'ADMIN'
        : String(pub?.role || 'CUSTOMER').toUpperCase(),
      passwordHash: typeof pub?.passwordHash === 'string' && pub.passwordHash ? pub.passwordHash : null,
      legacySupabasePasswordHash:
        typeof authU?.encrypted_password === 'string' && authU.encrypted_password
          ? authU.encrypted_password
          : null,
      createdAt: pub?.createdAt ? new Date(pub.createdAt) : authU?.created_at ? new Date(authU.created_at) : new Date(),
    };
  } catch (err) {
    resetPostgresSql();
    console.warn('[AuthStore] findPgAuthAccount warning:', err);
    return null;
  }
}

export async function createOrUpgradePgUserAccount(input: {
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string;
}): Promise<{ ok: true; user: PgAuthRecord } | { ok: false; conflict: boolean }> {
  const cleanEmail = input.email.trim().toLowerCase();
  const ready = await ensurePgAuthSchema();
  const sql = getPostgresSql();
  if (!ready || !sql) {
    return { ok: false, conflict: false };
  }

  try {
    const existing = await findPgAuthAccount(cleanEmail);
    const hasPasswordOrAuth = Boolean(existing?.passwordHash || existing?.legacySupabasePasswordHash);
    if (existing && hasPasswordOrAuth) {
      return { ok: false, conflict: true };
    }

    const role = isSuperAdminEmail(cleanEmail) ? 'ADMIN' : existing?.role || 'CUSTOMER';
    if (existing && !hasPasswordOrAuth) {
      const rows = await sql`
        UPDATE public."User"
        SET "fullName" = ${input.fullName || existing.fullName},
            phone = ${input.phone || existing.phone},
            "passwordHash" = ${input.passwordHash},
            role = ${role}::"Role",
            "updatedAt" = NOW()
        WHERE id = ${existing.id}
        RETURNING id, email, "fullName", phone, role::text AS role, "passwordHash", "createdAt"
      `;
      const row = rows[0] as Record<string, any>;
      return {
        ok: true,
        user: {
          id: String(row.id),
          email: cleanEmail,
          fullName: String(row.fullName || ''),
          phone: String(row.phone || ''),
          role: String(row.role || role),
          passwordHash: String(row.passwordHash),
          legacySupabasePasswordHash: null,
          createdAt: new Date(row.createdAt),
        },
      };
    }

    const newId = crypto.randomUUID();
    const rows = await sql`
      INSERT INTO public."User" (id, email, "fullName", phone, role, "passwordHash", "createdAt", "updatedAt")
      VALUES (${newId}, ${cleanEmail}, ${input.fullName}, ${input.phone}, ${role}::"Role", ${input.passwordHash}, NOW(), NOW())
      RETURNING id, email, "fullName", phone, role::text AS role, "passwordHash", "createdAt"
    `;
    const row = rows[0] as Record<string, any>;
    return {
      ok: true,
      user: {
        id: String(row.id),
        email: cleanEmail,
        fullName: String(row.fullName || ''),
        phone: String(row.phone || ''),
        role: String(row.role || role),
        passwordHash: String(row.passwordHash),
        legacySupabasePasswordHash: null,
        createdAt: new Date(row.createdAt),
      },
    };
  } catch (err: any) {
    if (err?.code === '23505') {
      return { ok: false, conflict: true };
    }
    resetPostgresSql();
    console.warn('[AuthStore] createOrUpgradePgUserAccount warning:', err);
    return { ok: false, conflict: false };
  }
}

export async function syncPgUserPasswordHash(input: {
  email: string;
  passwordHash: string;
  fullName?: string;
  phone?: string;
  preferredId?: string;
}): Promise<void> {
  const cleanEmail = input.email.trim().toLowerCase();
  const ready = await ensurePgAuthSchema();
  const sql = getPostgresSql();
  if (!ready || !sql) return;

  try {
    const existing = await sql`
      SELECT id FROM public."User" WHERE LOWER(email) = ${cleanEmail} LIMIT 1
    `;
    const role = isSuperAdminEmail(cleanEmail) ? 'ADMIN' : 'CUSTOMER';
    if (existing[0]) {
      await sql`
        UPDATE public."User"
        SET "passwordHash" = ${input.passwordHash},
            "updatedAt" = NOW()
        WHERE id = ${existing[0].id}
      `;
    } else {
      await sql`
        INSERT INTO public."User" (id, email, "fullName", phone, role, "passwordHash", "createdAt", "updatedAt")
        VALUES (
          ${input.preferredId || crypto.randomUUID()},
          ${cleanEmail},
          ${input.fullName || cleanEmail.split('@')[0] || 'User'},
          ${input.phone || ''},
          ${role}::"Role",
          ${input.passwordHash},
          NOW(),
          NOW()
        )
        ON CONFLICT (email) DO UPDATE SET
          "passwordHash" = EXCLUDED."passwordHash",
          "updatedAt" = NOW()
      `;
    }
  } catch (err) {
    resetPostgresSql();
    console.warn('[AuthStore] syncPgUserPasswordHash warning:', err);
  }
}

export async function createPgResetToken(userId: string, email: string, token: string, expiresAt: Date): Promise<boolean> {
  const ready = await ensurePgAuthSchema();
  const sql = getPostgresSql();
  if (!ready || !sql) return false;
  try {
    await sql`
      INSERT INTO public."PasswordResetToken" ("userId", email, token, "expiresAt")
      VALUES (${userId}, ${email.trim().toLowerCase()}, ${token}, ${expiresAt})
    `;
    return true;
  } catch (err) {
    resetPostgresSql();
    console.warn('[AuthStore] createPgResetToken warning:', err);
    return false;
  }
}

export async function consumePgResetTokenAndUpdatePassword(params: {
  token?: string;
  email?: string;
  passwordHash: string;
}): Promise<{ ok: boolean; error?: string }> {
  const ready = await ensurePgAuthSchema();
  const sql = getPostgresSql();
  if (!ready || !sql) return { ok: false };

  try {
    let targetEmail = params.email?.trim().toLowerCase();

    if (params.token) {
      const rows = await sql`
        SELECT id, email, "expiresAt", "usedAt"
        FROM public."PasswordResetToken"
        WHERE token = ${params.token}
        LIMIT 1
      `;
      const rec = rows[0] as Record<string, any> | undefined;
      if (!rec || rec.usedAt || new Date(rec.expiresAt) < new Date()) {
        return { ok: false, error: 'Reset link is invalid or expired.' };
      }
      targetEmail = String(rec.email).toLowerCase();
      await sql`
        UPDATE public."PasswordResetToken"
        SET "usedAt" = NOW()
        WHERE id = ${rec.id}
      `;
    }

    if (!targetEmail) {
      return { ok: false, error: 'Email or valid reset token is required.' };
    }

    const account = await findPgAuthAccount(targetEmail);
    if (!account) {
      return { ok: false, error: 'Account not found.' };
    }

    await syncPgUserPasswordHash({
      email: targetEmail,
      passwordHash: params.passwordHash,
      fullName: account.fullName,
      phone: account.phone,
      preferredId: account.id,
    });
    return { ok: true };
  } catch (err) {
    resetPostgresSql();
    console.warn('[AuthStore] consumePgResetToken warning:', err);
    return { ok: false };
  }
}

export async function findOrCreateOAuthPgUser(input: {
  email: string;
  fullName?: string;
}): Promise<{ user: PgAuthRecord | null; createdNow: boolean }> {
  const cleanEmail = input.email.trim().toLowerCase();
  const displayName = (input.fullName || '').trim() || cleanEmail.split('@')[0] || 'User';
  const ready = await ensurePgAuthSchema();
  const sql = getPostgresSql();
  if (!ready || !sql) {
    return { user: null, createdNow: false };
  }

  try {
    const existing = await findPgAuthAccount(cleanEmail);
    const role = isSuperAdminEmail(cleanEmail) ? 'ADMIN' : existing?.role || 'CUSTOMER';

    if (existing) {
      const updatedRows = await sql`
        UPDATE public."User"
        SET "fullName" = CASE WHEN COALESCE("fullName", '') = '' THEN ${displayName} ELSE "fullName" END,
            role = ${role}::"Role",
            "updatedAt" = NOW()
        WHERE LOWER(email) = ${cleanEmail}
        RETURNING id, email, "fullName", phone, role::text AS role, "passwordHash", "createdAt"
      `;
      const row = updatedRows[0] as Record<string, any> | undefined;
      if (row) {
        return {
          createdNow: false,
          user: {
            id: String(row.id),
            email: cleanEmail,
            fullName: String(row.fullName || displayName),
            phone: String(row.phone || existing.phone || ''),
            role: String(row.role || role),
            passwordHash: row.passwordHash ? String(row.passwordHash) : null,
            legacySupabasePasswordHash: existing.legacySupabasePasswordHash,
            createdAt: new Date(row.createdAt),
          },
        };
      }
      return {
        createdNow: false,
        user: {
          ...existing,
          fullName: existing.fullName || displayName,
          role,
        },
      };
    }

    const newId = crypto.randomUUID();
    const inserted = await sql`
      INSERT INTO public."User" (id, email, "fullName", phone, role, "createdAt", "updatedAt")
      VALUES (${newId}, ${cleanEmail}, ${displayName}, '', ${role}::"Role", NOW(), NOW())
      RETURNING id, email, "fullName", phone, role::text AS role, "passwordHash", "createdAt"
    `;
    const row = inserted[0] as Record<string, any>;
    return {
      createdNow: true,
      user: {
        id: String(row.id),
        email: cleanEmail,
        fullName: String(row.fullName || displayName),
        phone: String(row.phone || ''),
        role: String(row.role || role),
        passwordHash: null,
        legacySupabasePasswordHash: null,
        createdAt: new Date(row.createdAt),
      },
    };
  } catch (err) {
    resetPostgresSql();
    console.warn('[AuthStore] findOrCreateOAuthPgUser warning:', err);
    return { user: null, createdNow: false };
  }
}

export async function recordPgUserLogin(
  email: string,
  provider: 'email' | 'google' = 'email',
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return;
  const ready = await ensurePgAuthSchema();
  const sql = getPostgresSql();
  if (!ready || !sql) return;

  try {
    await sql`
      UPDATE public."User"
      SET "loginCount" = COALESCE("loginCount", 0) + 1,
          "visitCount" = GREATEST(COALESCE("visitCount", 0), COALESCE("loginCount", 0) + 1),
          "lastLoginAt" = NOW(),
          "lastVisitedAt" = NOW(),
          "authProvider" = CASE
            WHEN ${provider} = 'google' THEN 'google'
            ELSE COALESCE("authProvider", 'email')
          END,
          "updatedAt" = NOW()
      WHERE LOWER(email) = ${cleanEmail}
    `;
  } catch (err) {
    resetPostgresSql();
    console.warn('[AuthStore] recordPgUserLogin warning:', err);
  }
}

export async function recordPgUserVisit(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return;
  const ready = await ensurePgAuthSchema();
  const sql = getPostgresSql();
  if (!ready || !sql) return;

  try {
    await sql`
      UPDATE public."User"
      SET "visitCount" = COALESCE("visitCount", 0) + 1,
          "lastVisitedAt" = NOW(),
          "updatedAt" = NOW()
      WHERE LOWER(email) = ${cleanEmail}
    `;
  } catch (err) {
    resetPostgresSql();
    console.warn('[AuthStore] recordPgUserVisit warning:', err);
  }
}
