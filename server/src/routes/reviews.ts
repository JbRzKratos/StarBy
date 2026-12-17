import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { desc, eq, gte } from 'drizzle-orm';
import { db } from '../db';
import { coupons, reviews } from '../db/schema';
import { calculateCouponDiscount } from '../services/order';
import { getUserFromRequest } from './auth';

export const reviewsRouter = new Hono();

reviewsRouter.get('/reviews/home', async (c) => {
  const list = await db
    .select()
    .from(reviews)
    .where(gte(reviews.rating, 4))
    .orderBy(desc(reviews.createdAt))
    .limit(6);

  return c.json({ ok: true, success: true, reviews: list });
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

  const formatted = list.map((r) => ({
    ...r,
    title: null as string | null,
    text: r.comment,
    user: { id: 'customer', fullName: r.authorName },
  }));

  return c.json({
    ok: true,
    success: true,
    reviews: formatted,
    averageRating,
    totalCount: list.length,
    stats: { averageRating, totalReviews: list.length },
  });
});

const reviewSchema = z.object({
  authorName: z.string().trim().min(1).optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().optional(),
  title: z.string().trim().optional(),
  text: z.string().trim().optional(),
});

reviewsRouter.post(
  '/products/:id/reviews',
  zValidator('json', reviewSchema),
  async (c) => {
    const productId = c.req.param('id');
    const body = c.req.valid('json');
    const authUser = await getUserFromRequest(c.req.header('authorization'));

    const resolvedAuthor =
      body.authorName || authUser?.fullName || authUser?.email?.split('@')[0] || 'Customer';
    const resolvedComment =
      body.comment || [body.title, body.text].filter(Boolean).join(' — ').trim();
    if (!resolvedComment || resolvedComment.length < 3) {
      return c.json({ ok: false, success: false, message: 'Review comment is too short.' }, 400);
    }

    const [created] = await db
      .insert(reviews)
      .values({
        productId,
        authorName: resolvedAuthor,
        rating: body.rating,
        comment: resolvedComment,
        verified: Boolean(authUser),
      })
      .returning();

    return c.json({ ok: true, success: true, review: created }, 201);
  },
);

const couponSchema = z.object({
  code: z.string().trim().min(1),
  subtotal: z.number().nonnegative().optional(),
});

reviewsRouter.post('/coupons/validate', zValidator('json', couponSchema), async (c) => {
  const { code, subtotal = 1000 } = c.req.valid('json');
  const normalized = code.trim().toUpperCase();

  const dbCoupon = (
    await db.select().from(coupons).where(eq(coupons.code, normalized)).limit(1)
  )[0];
  if (dbCoupon) {
    const expired = dbCoupon.expiresAt && new Date(dbCoupon.expiresAt).getTime() < Date.now();
    const maxedOut =
      dbCoupon.maxUses !== null && dbCoupon.usageCount >= dbCoupon.maxUses;
    const minVal = dbCoupon.minOrderValue ?? 0;
    if (!dbCoupon.isActive || expired || maxedOut || subtotal < minVal) {
      return c.json(
        { ok: false, success: false, valid: false, message: 'Invalid or ineligible coupon code.' },
        400,
      );
    }
    const discount =
      dbCoupon.discountType === 'percentage'
        ? Math.round((subtotal * dbCoupon.discountValue) / 100)
        : dbCoupon.discountValue;
    return c.json({
      ok: true,
      success: true,
      valid: true,
      code: dbCoupon.code,
      discountType: dbCoupon.discountType,
      discountValue: dbCoupon.discountValue,
      discount,
      message: `Coupon ${dbCoupon.code} applied.`,
    });
  }

  const result = await calculateCouponDiscount(normalized, subtotal);
  if (!result.code || result.discount <= 0) {
    return c.json(
      { ok: false, success: false, valid: false, message: 'Invalid or ineligible coupon code.' },
      400,
    );
  }
  const discountType = result.code === 'FREGORO10' ? 'percentage' : 'fixed';
  const discountValue = result.code === 'FREGORO10' ? 10 : result.discount;
  return c.json({
    ok: true,
    success: true,
    valid: true,
    code: result.code,
    discountType,
    discountValue,
    discount: result.discount,
    message: `Coupon ${result.code} applied (-₹${result.discount}).`,
  });
});
