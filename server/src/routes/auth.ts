import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { passwordResetTokens, sessions, users } from '../db/schema';
import {
  formatAuthActor,
  getActorFromRequest,
  revokeAuthToken,
  signAuthToken,
  upsertLocalUserFromSupabase,
} from '../middleware/auth';
import { getEmailBaseUrl, sendPasswordResetEmail, sendWelcomeMemberEmail } from '../services/email';
import {
  isSuperAdminEmail,
  isSupabaseConfigured,
  supabaseRecoverPassword,
  supabaseSignInWithPassword,
  supabaseSignOut,
  supabaseSignUp,
} from '../services/supabase';

export const authRouter = new Hono();

export { getActorFromRequest as getUserFromRequest, isSuperAdminEmail };

const signupSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
  fullName: z.string().trim().min(2).default(''),
  phone: z.string().trim().default(''),
});

authRouter.post('/signup', zValidator('json', signupSchema), async (c) => {
  const { email, password, fullName, phone } = c.req.valid('json');
  const cleanEmail = email.toLowerCase();

  const existing = await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);
  if (existing[0]) {
    return c.json({ ok: false, error: 'An account with this email already exists.' }, 409);
  }

  if (isSupabaseConfigured()) {
    const supaSignup = await supabaseSignUp({ email: cleanEmail, password, fullName, phone });
    if (!supaSignup.ok) {
      if (/already registered|already exists/i.test(supaSignup.error)) {
        return c.json({ ok: false, error: 'An account with this email already exists.' }, 409);
      }
      return c.json({ ok: false, error: supaSignup.error }, supaSignup.status >= 500 ? 502 : 400);
    }
  }

  const passwordHash = await Bun.password.hash(password);
  const initialRole = isSuperAdminEmail(cleanEmail) ? 'ADMIN' : 'CUSTOMER';
  const [created] = await db
    .insert(users)
    .values({ email: cleanEmail, passwordHash, fullName, phone, role: initialRole })
    .returning({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      phone: users.phone,
      role: users.role,
      createdAt: users.createdAt,
    });

  const actor = formatAuthActor(created);
  const token = signAuthToken({
    email: actor.email,
    role: actor.role,
    name: actor.fullName,
    phone: actor.phone,
  });
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.insert(sessions).values({ token, userId: created.id, expiresAt }).onConflictDoNothing();

  sendWelcomeMemberEmail(created.email, created.fullName).catch(() => {});
  return c.json({ ok: true, token, user: actor }, 201);
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

authRouter.post('/login', zValidator('json', loginSchema), async (c) => {
  const { email, password } = c.req.valid('json');
  const cleanEmail = email.toLowerCase();

  const found = await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);
  let localUser = found[0];
  let authenticatedLocally = false;

  if (localUser) {
    authenticatedLocally = await Bun.password.verify(password, localUser.passwordHash);
  }

  if (!authenticatedLocally) {
    if (!isSupabaseConfigured()) {
      return c.json({ ok: false, error: 'Invalid email or password.' }, 401);
    }

    const supaRes = await supabaseSignInWithPassword(cleanEmail, password);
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
    const actor = formatAuthActor(synced.user, synced.supabaseId);
    const token = signAuthToken({
      email: actor.email,
      role: actor.role,
      name: actor.fullName,
      phone: actor.phone,
      sub: synced.supabaseId,
    });
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
    await db.insert(sessions).values({ token, userId: synced.user.id, expiresAt }).onConflictDoNothing();

    return c.json({
      ok: true,
      token,
      user: actor,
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

  const actor = formatAuthActor(localUser);
  const token = signAuthToken({
    email: actor.email,
    role: actor.role,
    name: actor.fullName,
    phone: actor.phone,
  });
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.insert(sessions).values({ token, userId: localUser.id, expiresAt }).onConflictDoNothing();

  return c.json({ ok: true, token, user: actor });
});

authRouter.post('/logout', async (c) => {
  const auth = c.req.header('authorization');
  if (auth?.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    revokeAuthToken(token);
    await db.delete(sessions).where(eq(sessions.token, token));
    if (isSupabaseConfigured() && token) {
      await supabaseSignOut(token);
    }
  }
  return c.json({ ok: true });
});

authRouter.get('/me', async (c) => {
  const user = await getActorFromRequest(c.req.header('authorization'));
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

  if (isSupabaseConfigured()) {
    await supabaseRecoverPassword(cleanEmail, `${getEmailBaseUrl()}/reset-password`).catch(() => {});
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

  return c.json({ ok: true, verified: true, welcome: true, email });
});
