import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { and, desc, eq, or } from 'drizzle-orm';
import { db } from '../db';
import {
  addresses,
  orderItems,
  orders,
  savedDesigns,
  wishlistItems,
} from '../db/schema';
import { getUserFromRequest } from './auth';
import {
  createPgAddress,
  createPgSavedDesign,
  deletePgAddress,
  getPgWishlistItems,
  listPgAccountOrders,
  listPgAddresses,
  listPgSavedDesigns,
  resolvePgUserId,
  togglePgWishlistItem,
} from '../services/account-store';

export const accountRouter = new Hono();

// ── Wishlist (supports both guest session & logged-in user) ───────────────────

accountRouter.get('/wishlist', async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const user = await getUserFromRequest(c.req.header('authorization'));
  const pgUserId = await resolvePgUserId(user);

  const pgItems = await getPgWishlistItems(pgUserId, sessionId);
  if (pgItems !== null) {
    return c.json({ ok: true, items: pgItems });
  }

  const rows = await db
    .select()
    .from(wishlistItems)
    .where(
      user
        ? or(eq(wishlistItems.userId, user.id), eq(wishlistItems.sessionId, sessionId))
        : eq(wishlistItems.sessionId, sessionId),
    );

  const productIds = Array.from(new Set(rows.map((r) => r.productId)));
  return c.json({ ok: true, items: productIds });
});

const wishlistToggleSchema = z.object({
  productId: z.string().min(1),
});

accountRouter.post('/wishlist/toggle', zValidator('json', wishlistToggleSchema), async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const user = await getUserFromRequest(c.req.header('authorization'));
  const { productId } = c.req.valid('json');
  const pgUserId = await resolvePgUserId(user);

  const pgItems = await togglePgWishlistItem(pgUserId, sessionId, productId);
  if (pgItems !== null) {
    return c.json({ ok: true, items: pgItems });
  }

  const existing = await db
    .select()
    .from(wishlistItems)
    .where(
      and(
        eq(wishlistItems.sessionId, sessionId),
        eq(wishlistItems.productId, productId),
      ),
    )
    .limit(1);

  if (existing[0]) {
    await db.delete(wishlistItems).where(eq(wishlistItems.id, existing[0].id));
  } else {
    await db.insert(wishlistItems).values({
      sessionId,
      userId: user?.id ?? null,
      productId,
    });
  }

  const rows = await db
    .select()
    .from(wishlistItems)
    .where(eq(wishlistItems.sessionId, sessionId));

  return c.json({ ok: true, items: Array.from(new Set(rows.map((r) => r.productId))) });
});

// ── Account Orders ────────────────────────────────────────────────────────────

accountRouter.get('/account/orders', async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const user = await getUserFromRequest(c.req.header('authorization'));
  const pgUserId = await resolvePgUserId(user);

  const [pgOrders, localOrders] = await Promise.all([
    user ? listPgAccountOrders(pgUserId, user.email) : Promise.resolve(null),
    (async () => {
      const foundOrders = await db
        .select()
        .from(orders)
        .where(
          user
            ? or(
                eq(orders.userId, user.id),
                eq(orders.customerEmail, user.email),
                eq(orders.sessionId, sessionId),
              )
            : eq(orders.sessionId, sessionId),
        )
        .orderBy(desc(orders.createdAt));

      return Promise.all(
        foundOrders.map(async (ord) => {
          const items = await db
            .select()
            .from(orderItems)
            .where(eq(orderItems.orderId, ord.id));
          return { ...ord, items };
        }),
      );
    })(),
  ]);

  // Merge Postgres + session local orders deduplicated by publicOrderId (prefer Postgres)
  const merged = new Map<string, any>();
  for (const ord of pgOrders || []) {
    merged.set(String(ord.publicOrderId || ord.id), ord);
  }
  for (const ord of localOrders || []) {
    const key = String(ord.publicOrderId || ord.id);
    if (!merged.has(key)) {
      merged.set(key, ord);
    }
  }

  const sorted = Array.from(merged.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return c.json({ ok: true, orders: sorted });
});

// ── Saved Addresses ───────────────────────────────────────────────────────────

accountRouter.get('/account/addresses', async (c) => {
  const user = await getUserFromRequest(c.req.header('authorization'));
  if (!user) return c.json({ ok: false, error: 'Authentication required' }, 401);

  const pgUserId = await resolvePgUserId(user);
  if (pgUserId) {
    const pgList = await listPgAddresses(pgUserId);
    if (pgList !== null) {
      return c.json({ ok: true, addresses: pgList });
    }
  }

  const list = await db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, user.id))
    .orderBy(desc(addresses.createdAt));

  return c.json({ ok: true, addresses: list });
});

const addressSchema = z.object({
  label: z.string().trim().default('Home'),
  name: z.string().trim().min(2),
  phone: z.string().trim().min(10),
  street: z.string().trim().min(3),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  zip: z.string().trim().min(4),
  country: z.string().trim().default('India'),
  isDefault: z.boolean().default(false),
});

accountRouter.post('/account/addresses', zValidator('json', addressSchema), async (c) => {
  const user = await getUserFromRequest(c.req.header('authorization'));
  if (!user) return c.json({ ok: false, error: 'Authentication required' }, 401);

  const body = c.req.valid('json');
  const pgUserId = await resolvePgUserId(user);
  if (pgUserId) {
    const pgCreated = await createPgAddress(pgUserId, body);
    if (pgCreated) {
      return c.json({ ok: true, address: pgCreated }, 201);
    }
  }

  const [created] = await db
    .insert(addresses)
    .values({ userId: user.id, ...body })
    .returning();

  return c.json({ ok: true, address: created }, 201);
});

accountRouter.delete('/account/addresses/:id', async (c) => {
  const user = await getUserFromRequest(c.req.header('authorization'));
  if (!user) return c.json({ ok: false, error: 'Authentication required' }, 401);

  const rawId = c.req.param('id').trim();
  const pgUserId = await resolvePgUserId(user);
  if (pgUserId && rawId) {
    await deletePgAddress(pgUserId, rawId);
  }

  const numericId = Number(rawId);
  if (Number.isInteger(numericId) && numericId > 0) {
    await db
      .delete(addresses)
      .where(and(eq(addresses.id, numericId), eq(addresses.userId, user.id)));
  }

  return c.json({ ok: true });
});

// ── Saved Custom Designs ──────────────────────────────────────────────────────

accountRouter.get('/account/designs', async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const user = await getUserFromRequest(c.req.header('authorization'));
  const pgUserId = await resolvePgUserId(user);

  const pgDesigns = await listPgSavedDesigns(pgUserId, sessionId);
  if (pgDesigns !== null) {
    return c.json({ ok: true, designs: pgDesigns });
  }

  const designs = await db
    .select()
    .from(savedDesigns)
    .where(
      user
        ? or(eq(savedDesigns.userId, user.id), eq(savedDesigns.sessionId, sessionId))
        : eq(savedDesigns.sessionId, sessionId),
    )
    .orderBy(desc(savedDesigns.createdAt));

  return c.json({ ok: true, designs });
});

const saveDesignSchema = z.object({
  title: z.string().trim().min(1),
  productId: z.string().min(1),
  garmentType: z.string().default('regular-t-shirt'),
  previewUrl: z.string().default(''),
  configData: z.record(z.unknown()),
});

accountRouter.post('/account/designs', zValidator('json', saveDesignSchema), async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const user = await getUserFromRequest(c.req.header('authorization'));
  const body = c.req.valid('json');
  const pgUserId = await resolvePgUserId(user);

  const pgCreated = await createPgSavedDesign(pgUserId, sessionId, body);
  if (pgCreated) {
    return c.json({ ok: true, design: pgCreated }, 201);
  }

  const [created] = await db
    .insert(savedDesigns)
    .values({
      sessionId,
      userId: user?.id ?? null,
      ...body,
    })
    .returning();

  return c.json({ ok: true, design: created }, 201);
});
