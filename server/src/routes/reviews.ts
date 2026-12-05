import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { desc, eq, gte } from 'drizzle-orm';
import { db } from '../db';
import { reviews } from '../db/schema';
import { calculateCouponDiscount } from '../services/order';

export const reviewsRouter = new Hono();

reviewsRouter.get('/reviews/home', async (c) => {
  const list = await db
    .select()
    .from(reviews)
    .where(gte(reviews.rating, 4))
    .orderBy(desc(reviews.createdAt))
    .limit(6);

  return c.json({ ok: true, reviews: list });
});

reviewsRouter.get('/products/:id/reviews', async (c) => {
  const productId = c.req.param('id');
  const list = await db
    .select()
    .from(reviews)
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt));

  const averageRating =
    list.length > 0
      ? Number((list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1))
      : 4.9;

  return c.json({ ok: true, reviews: list, averageRating, totalCount: list.length });
});

const reviewSchema = z.object({
  authorName: z.string().trim().min(2),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5),
});

reviewsRouter.post(
  '/products/:id/reviews',
  zValidator('json', reviewSchema),
  async (c) => {
    const productId = c.req.param('id');
    const body = c.req.valid('json');

    const [created] = await db
      .insert(reviews)
      .values({
        productId,
        ...body,
        verified: true,
      })
      .returning();

    return c.json({ ok: true, review: created }, 201);
  },
);

const couponSchema = z.object({
  code: z.string().trim().min(1),
  subtotal: z.number().nonnegative(),
});

reviewsRouter.post('/coupons/validate', zValidator('json', couponSchema), (c) => {
  const { code, subtotal } = c.req.valid('json');
  const result = calculateCouponDiscount(code, subtotal);
  if (!result.code || result.discount <= 0) {
    return c.json({ ok: false, message: 'Invalid or ineligible coupon code.' }, 400);
  }
  return c.json({
    ok: true,
    code: result.code,
    discount: result.discount,
    message: `Coupon ${result.code} applied (-₹${result.discount}).`,
  });
});
