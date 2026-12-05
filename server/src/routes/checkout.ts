import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { sessions } from '../db/schema';
import { addItemToCart, getCartWithItems } from '../services/cart';
import {
  getOrderByPublicId,
  initiateCheckout,
  verifyAndFinalizePayment,
} from '../services/order';

export const checkoutRouter = new Hono();

const addressShape = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: z.string().trim().min(7).max(18).default('9999999999'),
  street: z.string().trim().min(3),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  zip: z.string().trim().min(4).max(10),
  country: z.string().trim().default('India'),
});

const checkoutSchema = z.object({
  sessionId: z.string().min(1).optional(),
  couponCode: z.string().optional(),
  returnUrlBase: z.string().url().optional(),
  customer: addressShape.optional(),
  address: addressShape.optional(),
  items: z
    .array(
      z.object({
        productId: z.string(),
        variantId: z.string().optional(),
        quantity: z.number().int().positive().default(1),
        price: z.number().nonnegative().optional(),
        size: z.string().nullable().optional(),
        customization: z.record(z.unknown()).nullable().optional(),
      }),
    )
    .optional(),
});

checkoutRouter.post('/checkout', zValidator('json', checkoutSchema), async (c) => {
  const body = c.req.valid('json');
  const customer = body.customer || body.address;
  if (!customer) {
    return c.json({ ok: false, success: false, message: 'Customer shipping address is required' }, 400);
  }

  const sessionId =
    body.sessionId || c.req.header('x-cart-session') || 'guest-default';

  const authHeader = c.req.header('authorization');
  let userId: number | null = null;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const found = await db
      .select()
      .from(sessions)
      .where(eq(sessions.token, token))
      .limit(1);
    if (found[0] && found[0].expiresAt > new Date()) {
      userId = found[0].userId;
    }
  }

  // If caller posted direct items (e.g. Zustand cart on main's CheckoutView) and DB cart is empty, seed DB cart
  if (Array.isArray(body.items) && body.items.length > 0) {
    const existingCart = await getCartWithItems(sessionId);
    if (!existingCart.items.length) {
      for (const item of body.items) {
        await addItemToCart({
          sessionId,
          productId: item.productId,
          productSlug: item.productId,
          productName: item.productId,
          variantId: item.variantId || 'default',
          variantName: item.variantId || 'Standard',
          size: item.size || 'Standard',
          unitPrice: Math.max(1, Math.round(item.price || 639)),
          quantity: Math.max(1, Math.round(item.quantity || 1)),
          imageUrl: '',
          customization: item.customization || null,
        });
      }
    }
  }

  const returnUrlBase =
    body.returnUrlBase ||
    c.req.header('origin') ||
    process.env.PUBLIC_SITE_URL ||
    'http://localhost:4321';

  try {
    const result = await initiateCheckout({
      sessionId,
      userId,
      couponCode: body.couponCode,
      customer,
      returnUrlBase,
    });
    return c.json(
      {
        ok: true,
        success: true,
        orderId: result.publicOrderId,
        cashfreeOrderId: result.publicOrderId,
        cashfreeEnvironment: result.environment,
        ...result,
      },
      201,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Checkout failed';
    return c.json({ ok: false, success: false, message, error: message }, 400);
  }
});

const verifySchema = z.object({
  orderId: z.string().min(1).optional(),
  cashfreeOrderId: z.string().min(1).optional(),
});

async function handleVerify(orderIdRaw: string) {
  const result = await verifyAndFinalizePayment(orderIdRaw);
  return {
    ok: true,
    success: true,
    status: result.order.paymentStatus,
    orderId: result.order.id,
    publicOrderId: result.order.publicOrderId,
    amount: result.order.total,
    ...result,
  };
}

checkoutRouter.post(
  '/payments/verify',
  zValidator('json', verifySchema),
  async (c) => {
    const body = c.req.valid('json');
    const id = body.orderId || body.cashfreeOrderId;
    if (!id) return c.json({ ok: false, success: false, message: 'orderId required' }, 400);
    try {
      return c.json(await handleVerify(id));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Payment verification failed';
      return c.json({ ok: false, success: false, status: 'failed', message, error: message }, 400);
    }
  },
);

checkoutRouter.post(
  '/verify-payment',
  zValidator('json', verifySchema),
  async (c) => {
    const body = c.req.valid('json');
    const id = body.cashfreeOrderId || body.orderId;
    if (!id) return c.json({ ok: false, success: false, message: 'cashfreeOrderId required' }, 400);
    try {
      return c.json(await handleVerify(id));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Payment verification failed';
      return c.json({ ok: false, success: false, status: 'failed', message, error: message }, 400);
    }
  },
);

checkoutRouter.post('/track', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const orderId = String(body.orderId || '').trim();
  if (!orderId) return c.json({ ok: false, success: false, error: 'orderId is required' }, 400);
  const result = await getOrderByPublicId(orderId);
  if (!result) {
    return c.json({ ok: false, success: false, message: 'Order not found' }, 404);
  }
  if (
    body.email &&
    result.order.customerEmail.toLowerCase() !== String(body.email).trim().toLowerCase()
  ) {
    return c.json({ ok: false, success: false, message: 'Email does not match order' }, 403);
  }
  return c.json({ ok: true, success: true, ...result });
});

checkoutRouter.get('/orders/:publicOrderId', async (c) => {
  const publicOrderId = c.req.param('publicOrderId');
  const result = await getOrderByPublicId(publicOrderId);
  if (!result) {
    return c.json({ ok: false, error: 'Order not found' }, 404);
  }
  return c.json({ ok: true, ...result });
});
