import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { eq, sql as drizzleSql } from 'drizzle-orm';
import { db } from '../db';
import { passwordResetTokens, sessions, users } from '../db/schema';
import { appConfig } from '../config/env';
import {
  formatAuthActor,
  getActorFromRequest,
  revokeAuthToken,
  signAuthToken,
  signOAuthState,
  upsertLocalUserFromSupabase,
  verifyOAuthState,
} from '../middleware/auth';
import { getEmailBaseUrl, sendPasswordResetEmail, sendWelcomeMemberEmail } from '../services/email';
import {
  createOrUpgradePgUserAccount,
  createPgResetToken,
  consumePgResetTokenAndUpdatePassword,
  findOrCreateOAuthPgUser,
  findPgAuthAccount,
  recordPgUserLogin,
  recordPgUserVisit,
  syncPgUserPasswordHash,
} from '../services/auth-store';
import {
  isSuperAdminEmail,
  isSupabaseConfigured,
  supabaseRecoverPassword,
  supabaseSignInWithPassword,
  supabaseSignOut,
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

  const existingLocal = await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);
  if (existingLocal[0]) {
    return c.json(
      { ok: false, error: 'An account with this email already exists. Please sign in instead.' },
      409,
    );
  }

  const passwordHash = await Bun.password.hash(password);
  const pgResult = await createOrUpgradePgUserAccount({
    email: cleanEmail,
    passwordHash,
    fullName,
    phone,
  });

  if (!pgResult.ok && pgResult.conflict) {
    return c.json(
      { ok: false, error: 'An account with this email already exists. Please sign in instead.' },
      409,
    );
  }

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

  const actor = formatAuthActor(created, pgResult.ok ? pgResult.user.id : null);
  const token = signAuthToken({
    email: actor.email,
    role: actor.role,
    name: actor.fullName,
    phone: actor.phone,
    sub: actor.supabaseId,
  });
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.insert(sessions).values({ token, userId: created.id, expiresAt }).onConflictDoNothing();

  await Promise.all([
    recordPgUserLogin(created.email, 'email'),
    db
      .update(users)
      .set({
        loginCount: drizzleSql`${users.loginCount} + 1`,
        visitCount: drizzleSql`${users.visitCount} + 1`,
        lastLoginAt: new Date(),
        lastVisitedAt: new Date(),
        authProvider: 'email',
      })
      .where(eq(users.id, created.id))
      .catch(() => {}),
  ]);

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
  let localUser: {
    id: number;
    email: string;
    fullName: string;
    phone: string;
    role: string;
    createdAt: Date;
  } | undefined = found[0];
  let authenticatedLocally = false;

  if (found[0]) {
    authenticatedLocally = await Bun.password.verify(password, found[0].passwordHash);
  }

  let resolvedSupabaseId: string | null = null;

  if (!authenticatedLocally) {
    const pgAcc = await findPgAuthAccount(cleanEmail);
    let verifiedViaPgOrAuth = false;

    if (pgAcc?.passwordHash) {
      verifiedViaPgOrAuth = await Bun.password.verify(password, pgAcc.passwordHash);
    }
    if (!verifiedViaPgOrAuth && pgAcc?.legacySupabasePasswordHash) {
      verifiedViaPgOrAuth = await Bun.password.verify(password, pgAcc.legacySupabasePasswordHash);
      if (verifiedViaPgOrAuth) {
        const freshHash = await Bun.password.hash(password);
        await syncPgUserPasswordHash({
          email: cleanEmail,
          passwordHash: freshHash,
          fullName: pgAcc.fullName,
          phone: pgAcc.phone,
          preferredId: pgAcc.id,
        });
      }
    }

    if (verifiedViaPgOrAuth && pgAcc) {
      const synced = await upsertLocalUserFromSupabase(
        {
          id: pgAcc.id,
          email: pgAcc.email,
          phone: pgAcc.phone,
          user_metadata: { full_name: pgAcc.fullName },
          app_metadata: { role: pgAcc.role },
        },
        password,
      );
      localUser = synced.user;
      resolvedSupabaseId = synced.supabaseId ?? pgAcc.id;
      authenticatedLocally = true;
    } else if (isSupabaseConfigured()) {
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

      const freshHash = await Bun.password.hash(password);
      await syncPgUserPasswordHash({
        email: cleanEmail,
        passwordHash: freshHash,
        preferredId: supaRes.data.user.id,
      });

      const synced = await upsertLocalUserFromSupabase(supaRes.data.user, password);
      localUser = synced.user;
      resolvedSupabaseId = synced.supabaseId ?? supaRes.data.user.id;
      authenticatedLocally = true;
    }
  }

  if (!authenticatedLocally || !localUser) {
    return c.json({ ok: false, error: 'Invalid email or password.' }, 401);
  }

  if (isSuperAdminEmail(localUser.email) && localUser.role !== 'ADMIN') {
    const [promoted] = await db
      .update(users)
      .set({ role: 'ADMIN' })
      .where(eq(users.id, localUser.id))
      .returning();
    if (promoted) localUser = promoted;
  }

  const actor = formatAuthActor(localUser, resolvedSupabaseId);
  const token = signAuthToken({
    email: actor.email,
    role: actor.role,
    name: actor.fullName,
    phone: actor.phone,
    sub: resolvedSupabaseId,
  });
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.insert(sessions).values({ token, userId: localUser.id, expiresAt }).onConflictDoNothing();

  await Promise.all([
    recordPgUserLogin(actor.email, 'email'),
    db
      .update(users)
      .set({
        loginCount: drizzleSql`${users.loginCount} + 1`,
        visitCount: drizzleSql`${users.visitCount} + 1`,
        lastLoginAt: new Date(),
        lastVisitedAt: new Date(),
      })
      .where(eq(users.id, localUser.id))
      .catch(() => {}),
  ]);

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

authRouter.post('/visit', async (c) => {
  const user = await getActorFromRequest(c.req.header('authorization'));
  if (!user) {
    return c.json({ ok: true, tracked: false });
  }
  await Promise.all([
    recordPgUserVisit(user.email),
    db
      .update(users)
      .set({
        visitCount: drizzleSql`${users.visitCount} + 1`,
        lastVisitedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .catch(() => {}),
  ]);
  return c.json({ ok: true, tracked: true });
});

const resetRequestSchema = z.object({
  email: z.string().trim().email(),
});

authRouter.post('/forgot-password', zValidator('json', resetRequestSchema), async (c) => {
  const cleanEmail = c.req.valid('json').email.toLowerCase();
  const found = await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);
  const pgAcc = await findPgAuthAccount(cleanEmail);

  const targetUserId = pgAcc?.id || (found[0] ? String(found[0].id) : null);
  const targetName = pgAcc?.fullName || found[0]?.fullName || '';

  if (targetUserId) {
    const token = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await createPgResetToken(targetUserId, cleanEmail, token, expiresAt);
    if (found[0]) {
      await db.insert(passwordResetTokens).values({
        userId: found[0].id,
        email: cleanEmail,
        token,
        expiresAt,
      });
    }
    const resetLink = `${getEmailBaseUrl()}/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(cleanEmail)}`;
    sendPasswordResetEmail(cleanEmail, resetLink, targetName).catch(() => {});
  } else if (isSupabaseConfigured()) {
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
  const actor = await getActorFromRequest(c.req.header('authorization'));
  let targetEmail = email?.toLowerCase() || actor?.email?.toLowerCase();

  const passwordHash = await Bun.password.hash(newPassword);

  const pgResult = await consumePgResetTokenAndUpdatePassword({
    token,
    email: targetEmail,
    passwordHash,
  });
  if (pgResult.error) {
    const status = /not found/i.test(pgResult.error) ? 404 : 400;
    return c.json({ ok: false, error: pgResult.error }, status);
  }

  if (token) {
    const rows = await db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token))
      .limit(1);
    const rec = rows[0];
    if (rec && !rec.usedAt && rec.expiresAt >= new Date()) {
      targetEmail = rec.email.toLowerCase();
      await db
        .update(passwordResetTokens)
        .set({ usedAt: new Date() })
        .where(eq(passwordResetTokens.id, rec.id));
    } else if (!pgResult.ok) {
      return c.json({ ok: false, error: 'Reset link is invalid or expired.' }, 400);
    }
  }

  if (!targetEmail && !pgResult.ok) {
    return c.json({ ok: false, error: 'Email or valid reset token is required.' }, 400);
  }

  if (targetEmail) {
    const updated = await db
      .update(users)
      .set({ passwordHash })
      .where(eq(users.email, targetEmail))
      .returning({ id: users.id });
    if (!updated[0] && !pgResult.ok) {
      return c.json({ ok: false, error: 'Account not found.' }, 404);
    }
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

// ─── Google OAuth 2.0 ────────────────────────────────────────────────────────

function resolveGoogleOAuthOrigin(
  reqUrl: string,
  referer?: string | null,
  forwardedOrigin?: string | null,
): string {
  for (const candidate of [forwardedOrigin, referer, reqUrl]) {
    if (!candidate) continue;
    try {
      const host = new URL(candidate).hostname.toLowerCase();
      if (host === 'www.fregorostudios.com') return 'https://www.fregorostudios.com';
      if (host === 'fregorostudios.com') return 'https://fregorostudios.com';
    } catch {
      // ignore invalid URL
    }
  }
  return appConfig.siteUrl.includes('www.fregorostudios.com')
    ? 'https://www.fregorostudios.com'
    : 'https://fregorostudios.com';
}

function sanitizeInternalRedirect(raw?: string | null, fallback = ''): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;
  return trimmed;
}

authRouter.get('/google', async (c) => {
  if (!appConfig.google.clientId || !appConfig.google.clientSecret) {
    return c.redirect('/login?error=' + encodeURIComponent('Google sign-in is not configured yet.'));
  }

  const callbackOrigin = resolveGoogleOAuthOrigin(
    c.req.url,
    c.req.header('referer'),
    c.req.header('x-forwarded-origin'),
  );
  const redirectTo = sanitizeInternalRedirect(c.req.query('redirectTo'), '');
  const state = signOAuthState({ redirectTo, callbackOrigin });
  const redirectUri = `${callbackOrigin}/api/auth/google/callback`;

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', appConfig.google.clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('prompt', 'select_account');
  authUrl.searchParams.set('state', state);

  return c.redirect(authUrl.toString(), 302);
});

authRouter.get('/google/callback', async (c) => {
  const oauthErr = c.req.query('error');
  const code = c.req.query('code') || '';
  const stateParam = c.req.query('state') || '';
  const state = verifyOAuthState(stateParam);
  const fallbackOrigin = resolveGoogleOAuthOrigin(
    c.req.url,
    c.req.header('referer'),
    c.req.header('x-forwarded-origin'),
  );
  const origin = state?.callbackOrigin || fallbackOrigin;
  const loginBase = state?.redirectTo === '/admin' ? `${origin}/admin` : `${origin}/login`;

  if (oauthErr) {
    return c.redirect(
      `${loginBase}?error=${encodeURIComponent(
        oauthErr === 'access_denied'
          ? 'Google sign-in was cancelled.'
          : 'Google sign-in could not be completed.',
      )}`,
      302,
    );
  }

  if (!state || !code || !appConfig.google.clientId || !appConfig.google.clientSecret) {
    return c.redirect(
      `${loginBase}?error=${encodeURIComponent('Invalid or expired Google sign-in session. Please try again.')}`,
      302,
    );
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: appConfig.google.clientId,
        client_secret: appConfig.google.clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });
    const tokenData = (await tokenRes.json().catch(() => ({}))) as Record<string, any>;
    if (!tokenRes.ok || !tokenData.access_token) {
      return c.redirect(
        `${loginBase}?error=${encodeURIComponent('Could not verify Google sign-in token. Please try again.')}`,
        302,
      );
    }

    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = (await userInfoRes.json().catch(() => ({}))) as Record<string, any>;
    const email = typeof profile.email === 'string' ? profile.email.trim().toLowerCase() : '';
    const emailVerified = profile.email_verified === true || profile.verified_email === true;

    if (!email || !emailVerified) {
      return c.redirect(
        `${loginBase}?error=${encodeURIComponent('A verified Google email address is required to sign in.')}`,
        302,
      );
    }

    const fullName =
      (typeof profile.name === 'string' && profile.name.trim()) || email.split('@')[0] || 'User';

    const { user: pgUser, createdNow } = await findOrCreateOAuthPgUser({
      email,
      fullName,
    });

    const synced = await upsertLocalUserFromSupabase({
      id: pgUser?.id || String(profile.sub || `google_${email}`),
      email,
      phone: pgUser?.phone || '',
      user_metadata: { full_name: pgUser?.fullName || fullName },
      app_metadata: { role: pgUser?.role || (isSuperAdminEmail(email) ? 'ADMIN' : 'CUSTOMER') },
    });

    const actor = formatAuthActor(synced.user, synced.supabaseId);
    const token = signAuthToken({
      email: actor.email,
      role: actor.role,
      name: actor.fullName,
      phone: actor.phone,
      sub: actor.supabaseId,
    });
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
    await db.insert(sessions).values({ token, userId: synced.user.id, expiresAt }).onConflictDoNothing();

    await Promise.all([
      recordPgUserLogin(actor.email, 'google'),
      db
        .update(users)
        .set({
          loginCount: drizzleSql`${users.loginCount} + 1`,
          visitCount: drizzleSql`${users.visitCount} + 1`,
          lastLoginAt: new Date(),
          lastVisitedAt: new Date(),
          authProvider: 'google',
        })
        .where(eq(users.id, synced.user.id))
        .catch(() => {}),
    ]);

    if (createdNow) {
      sendWelcomeMemberEmail(actor.email, actor.fullName).catch(() => {});
    }

    const targetNext =
      sanitizeInternalRedirect(state.redirectTo, '') || (actor.isAdmin ? '/admin' : '/account');
    const confirmUrl = new URL('/auth/confirm', origin);
    confirmUrl.hash = new URLSearchParams({
      oauth_token: token,
      next: targetNext,
    }).toString();

    return c.redirect(confirmUrl.toString(), 302);
  } catch (err) {
    console.error('[Google OAuth] Callback error:', err);
    return c.redirect(
      `${loginBase}?error=${encodeURIComponent('Unable to sign in with Google right now. Please try again.')}`,
      302,
    );
  }
});
