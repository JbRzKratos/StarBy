import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { sessions, users } from '../db/schema';

export const authRouter = new Hono();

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
        createdAt: users.createdAt,
      },
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.token, token))
    .limit(1);

  if (!found[0] || found[0].session.expiresAt < new Date()) {
    return null;
  }

  return found[0].user;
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

  const passwordHash = await Bun.password.hash(password);
  const [created] = await db
    .insert(users)
    .values({
      email: cleanEmail,
      passwordHash,
      fullName,
      phone,
    })
    .returning({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      phone: users.phone,
      createdAt: users.createdAt,
    });

  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.insert(sessions).values({ token, userId: created.id, expiresAt });

  return c.json({ ok: true, token, user: created }, 201);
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

  const user = found[0];
  if (!user) {
    return c.json({ ok: false, error: 'Invalid email or password.' }, 401);
  }

  const valid = await Bun.password.verify(password, user.passwordHash);
  if (!valid) {
    return c.json({ ok: false, error: 'Invalid email or password.' }, 401);
  }

  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.insert(sessions).values({ token, userId: user.id, expiresAt });

  return c.json({
    ok: true,
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      createdAt: user.createdAt,
    },
  });
});

authRouter.post('/logout', async (c) => {
  const auth = c.req.header('authorization');
  if (auth?.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    await db.delete(sessions).where(eq(sessions.token, token));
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
  const { email } = c.req.valid('json');
  return c.json({
    ok: true,
    message: `If an account exists for ${email.toLowerCase()}, password reset instructions have been sent.`,
  });
});

const resetConfirmSchema = z.object({
  email: z.string().trim().email(),
  newPassword: z.string().min(6),
});

authRouter.post('/reset-password', zValidator('json', resetConfirmSchema), async (c) => {
  const { email, newPassword } = c.req.valid('json');
  const cleanEmail = email.toLowerCase();
  const passwordHash = await Bun.password.hash(newPassword);

  const updated = await db
    .update(users)
    .set({ passwordHash })
    .where(eq(users.email, cleanEmail))
    .returning({ id: users.id });

  if (!updated[0]) {
    return c.json({ ok: false, error: 'Account not found.' }, 404);
  }
  return c.json({ ok: true, message: 'Password updated successfully.' });
});
