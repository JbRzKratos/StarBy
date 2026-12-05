import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { passwordResetTokens, sessions, users } from '../db/schema';
import { sendPasswordResetEmail, sendWelcomeMemberEmail, getEmailBaseUrl } from '../services/email';
import {
  getSupabaseUserDisplayName,
  isSuperAdminEmail as isConfiguredSuperAdminEmail,
  resolveSupabaseConfig,
  supabaseGetUser,
  supabaseRecoverPassword,
  supabaseSignInWithPassword,
  supabaseSignOut,
  supabaseSignUp,
  type SupabaseAuthUser,
} from '../../../src/lib/supabase-rest';

export const authRouter = new Hono();

export const SUPER_ADMIN_EMAILS = new Set(
  (process.env.SUPERADMIN_EMAILS || 'gokul30sep@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);

export function isSuperAdminEmail(email?: string | null): boolean {
  return Boolean(
    email &&
      (SUPER_ADMIN_EMAILS.has(email.trim().toLowerCase()) ||
        isConfiguredSuperAdminEmail(email, process.env.SUPERADMIN_EMAILS)),
  );
}

type BunSqlClient = {
  unsafe: (query: string, params?: unknown[]) => Promise<Array<Record<string, unknown>>>;
};

let cachedPgClient: BunSqlClient | null | undefined;

function getSupabasePgClient(): BunSqlClient | null {
  if (cachedPgClient !== undefined) return cachedPgClient;
  const dbUrl = (process.env.DATABASE_URL || process.env.DIRECT_URL || '').trim();
  const SqlCtor = (Bun as unknown as { SQL?: new (url: string) => BunSqlClient }).SQL;
  if (!dbUrl || !SqlCtor) {
    cachedPgClient = null;
    return null;
  }
  try {
    cachedPgClient = new SqlCtor(dbUrl);
  } catch {
    cachedPgClient = null;
  }
  return cachedPgClient;
}

async function lookupSupabasePgProfile(
  email: string,
): Promise<{ role?: string; name?: string; phone?: string } | null> {
  const client = getSupabasePgClient();
  if (!client) return null;
  try {
    const rows = await client.unsafe(
      'SELECT role, name, phone FROM public."User" WHERE LOWER(email) = $1 LIMIT 1',
      [email.toLowerCase()],
    );
    const row = rows[0];
    if (!row) return null;
    return {
      role: typeof row.role === 'string' ? row.role.toUpperCase() : undefined,
      name: typeof row.name === 'string' ? row.name : undefined,
      phone: typeof row.phone === 'string' ? row.phone : undefined,
    };
  } catch {
    return null;
  }
}

function buildAuthUserResponse(u: {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  role: string;
  createdAt: Date;
}) {
  const superAdmin = isSuperAdminEmail(u.email);
  const role = superAdmin ? 'ADMIN' : (u.role || 'CUSTOMER').toUpperCase();
  const isAdmin = superAdmin || role === 'ADMIN';
  return {
    ...u,
    role,
    isAdmin,
    isStaff: isAdmin || role === 'STAFF',
  };
}

async function upsertLocalUserFromSupabase(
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
    return updated;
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
  return created;
}

export async function getUserFromRequest(authHeader?: string) {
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
    return buildAuthUserResponse(found[0].user);
  }

  const supaCfg = resolveSupabaseConfig(process.env);
  if (!supaCfg) return null;

  const supaUserRes = await supabaseGetUser(supaCfg, token);
  if (!supaUserRes.ok || !supaUserRes.data.email) return null;

  const synced = await upsertLocalUserFromSupabase(supaUserRes.data);
  return buildAuthUserResponse(synced);
}

const signupSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
  fullName: z.string().trim().min(2).default(''),
  phone: z.string().trim().default(''),
});

authRouter.post('/signup', zValidator('json', signupSchema), async (c) => {
  const { email, password, fullName, phone } = c.req.valid('json');
  const cleanEmail = email.toLowerCase();

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, cleanEmail))
    .limit(1);

  if (existing[0]) {
    return c.json({ ok: false, error: 'An account with this email already exists.' }, 409);
  }

  const supaCfg = resolveSupabaseConfig(process.env);
  if (supaCfg) {
    const supaSignup = await supabaseSignUp(supaCfg, {
      email: cleanEmail,
      password,
      fullName,
      phone,
    });
    if (!supaSignup.ok) {
      if (/already registered|already exists/i.test(supaSignup.error)) {
        return c.json({ ok: false, error: 'An account with this email already exists.' }, 409);
      }
      return c.json(
        { ok: false, error: supaSignup.error },
        supaSignup.status >= 500 ? 502 : 400,
      );
    }
  }

  const passwordHash = await Bun.password.hash(password);
  const initialRole = isSuperAdminEmail(cleanEmail) ? 'ADMIN' : 'CUSTOMER';
  const [created] = await db
    .insert(users)
    .values({
      email: cleanEmail,
      passwordHash,
      fullName,
      phone,
      role: initialRole,
    })
    .returning({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      phone: users.phone,
      role: users.role,
      createdAt: users.createdAt,
    });

  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.insert(sessions).values({ token, userId: created.id, expiresAt });

  const isAdmin = isSuperAdminEmail(created.email);
  sendWelcomeMemberEmail(created.email, created.fullName).catch(() => {});
  return c.json(
    {
      ok: true,
      token,
      user: { ...created, isAdmin, isStaff: isAdmin || created.role === 'STAFF' },
    },
    201,
  );
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

authRouter.post('/login', zValidator('json', loginSchema), async (c) => {
  const { email, password } = c.req.valid('json');
  const cleanEmail = email.toLowerCase();

  const found = await db
    .select()
    .from(users)
    .where(eq(users.email, cleanEmail))
    .limit(1);

  let localUser = found[0];
  let authenticatedLocally = false;

  if (localUser) {
    authenticatedLocally = await Bun.password.verify(password, localUser.passwordHash);
  }

  if (!authenticatedLocally) {
    const supaCfg = resolveSupabaseConfig(process.env);
    if (!supaCfg) {
      return c.json({ ok: false, error: 'Invalid email or password.' }, 401);
    }

    const supaRes = await supabaseSignInWithPassword(supaCfg, cleanEmail, password);
    if (!supaRes.ok) {
      if (supaRes.status >= 500) {
        return c.json({ ok: false, error: supaRes.error }, 502);
      }
      if (/email not confirmed/i.test(supaRes.error)) {
        return c.json(
          { ok: false, error: 'Please confirm your email address before signing in.' },
          401,
        );
      }
      return c.json({ ok: false, error: 'Invalid email or password.' }, 401);
    }

    const synced = await upsertLocalUserFromSupabase(supaRes.data.user, password);
    const token = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
    await db.insert(sessions).values({ token, userId: synced.id, expiresAt });

    return c.json({
      ok: true,
      token,
      user: buildAuthUserResponse(synced),
    });
  }

  if (isSuperAdminEmail(localUser.email) && localUser.role !== 'ADMIN') {
    const [promoted] = await db
      .update(users)
      .set({ role: 'ADMIN' })
      .where(eq(users.id, localUser.id))
      .returning();
    if (promoted) localUser = promoted;
  }

  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.insert(sessions).values({ token, userId: localUser.id, expiresAt });

  return c.json({
    ok: true,
    token,
    user: buildAuthUserResponse(localUser),
  });
});

authRouter.post('/logout', async (c) => {
  const auth = c.req.header('authorization');
  if (auth?.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    await db.delete(sessions).where(eq(sessions.token, token));
    const supaCfg = resolveSupabaseConfig(process.env);
    if (supaCfg && token) {
      await supabaseSignOut(supaCfg, token);
    }
  }
  return c.json({ ok: true });
});

authRouter.get('/me', async (c) => {
  const user = await getUserFromRequest(c.req.header('authorization'));
  return c.json({ ok: true, user });
});

const resetRequestSchema = z.object({
  email: z.string().trim().email(),
});

authRouter.post('/forgot-password', zValidator('json', resetRequestSchema), async (c) => {
  const cleanEmail = c.req.valid('json').email.toLowerCase();
  const found = await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);

  if (found[0]) {
    const token = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await db.insert(passwordResetTokens).values({
      userId: found[0].id,
      email: cleanEmail,
      token,
      expiresAt,
    });
    const resetLink = `${getEmailBaseUrl()}/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(cleanEmail)}`;
    sendPasswordResetEmail(cleanEmail, resetLink, found[0].fullName).catch(() => {});
  }

  const supaCfg = resolveSupabaseConfig(process.env);
  if (supaCfg) {
    await supabaseRecoverPassword(supaCfg, cleanEmail, `${getEmailBaseUrl()}/reset-password`).catch(
      () => {},
    );
  }

  return c.json({
    ok: true,
    message: `If an account exists for ${cleanEmail}, password reset instructions have been sent.`,
  });
});

const resetConfirmSchema = z.object({
  email: z.string().trim().email().optional(),
  token: z.string().min(10).optional(),
  newPassword: z.string().min(6),
});

authRouter.post('/reset-password', zValidator('json', resetConfirmSchema), async (c) => {
  const { email, token, newPassword } = c.req.valid('json');
  let targetEmail = email?.toLowerCase();

  if (token) {
    const rows = await db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token))
      .limit(1);
    const rec = rows[0];
    if (!rec || rec.usedAt || rec.expiresAt < new Date()) {
      return c.json({ ok: false, error: 'Reset link is invalid or expired.' }, 400);
    }
    targetEmail = rec.email.toLowerCase();
    await db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, rec.id));
  }

  if (!targetEmail) {
    return c.json({ ok: false, error: 'Email or valid reset token is required.' }, 400);
  }

  const passwordHash = await Bun.password.hash(newPassword);
  const updated = await db
    .update(users)
    .set({ passwordHash })
    .where(eq(users.email, targetEmail))
    .returning({ id: users.id });

  if (!updated[0]) {
    return c.json({ ok: false, error: 'Account not found.' }, 404);
  }
  return c.json({ ok: true, message: 'Password updated successfully.' });
});

authRouter.get('/confirm', async (c) => {
  const type = c.req.query('type') || '';
  const token = c.req.query('token') || c.req.query('token_hash') || '';
  const email = c.req.query('email') || '';

  if (type === 'recovery') {
    return c.json({
      ok: true,
      redirect: `/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`,
    });
  }

  if (email && (type === 'signup' || type === 'email')) {
    sendWelcomeMemberEmail(email).catch(() => {});
  }

  return c.json({
    ok: true,
    verified: true,
    welcome: true,
    email,
  });
});
