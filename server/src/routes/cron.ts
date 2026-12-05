import { Hono } from 'hono';
import { and, eq, isNull, lte, sql } from 'drizzle-orm';
import { db } from '../db';
import { limitedEditions, limitedEditionReservations, limitedEditionStock } from '../db/schema';

export const cronRouter = new Hono();

/**
 * Releases expired limited-edition stock reservations so abandoned checkouts
 * do not hold limited inventory indefinitely.
 */
cronRouter.get('/limited-edition', async (c) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return c.json({ success: false, message: 'CRON_SECRET is not configured.' }, 503);
  }

  const authorization = c.req.header('authorization') || '';
  if (authorization !== `Bearer ${secret}`) {
    return c.json({ success: false, message: 'Unauthorized.' }, 401);
  }

  try {
    const now = new Date();
    const expired = await db
      .select()
      .from(limitedEditionReservations)
      .where(and(isNull(limitedEditionReservations.releasedAt), lte(limitedEditionReservations.expiresAt, now)));

    let releasedCount = 0;
    for (const resv of expired) {
      await db.transaction(async (tx) => {
        const [updated] = await tx
          .update(limitedEditionReservations)
          .set({ releasedAt: now })
          .where(and(eq(limitedEditionReservations.id, resv.id), isNull(limitedEditionReservations.releasedAt)))
          .returning();
        if (!updated) return;

        await tx
          .update(limitedEditionStock)
          .set({
            available: sql`LEAST(${limitedEditionStock.capacity}, ${limitedEditionStock.available} + ${resv.quantity})`,
          })
          .where(eq(limitedEditionStock.id, resv.stockId));

        releasedCount++;
      });
    }

    const editions = await db.select({ id: limitedEditions.id }).from(limitedEditions);
    return c.json({ success: true, editions: editions.length, releasedReservations: releasedCount });
  } catch (err) {
    console.error('[cron/limited-edition] reconciliation failed', err);
    return c.json({ success: false, message: 'Could not reconcile limited-edition holds.' }, 500);
  }
});
