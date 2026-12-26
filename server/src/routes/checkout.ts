import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { getActorFromRequest } from '../middleware/auth';
import { addItemToCart, clearCart } from '../services/cart';
import { getLivePricesPayload } from '../services/catalog';
import {
  getArtworkCharge,
  getGarmentSizePrice,
  normalizeGarmentId,
  PLAIN_PRODUCT_TO_GARMENT,
} from '../../../src/lib/garment-pricing';
import { resolvePosterUnitPrice } from '../../../src/lib/poster-pricing';
import {
  findMatchingSplitVariantPrice,
  inferSplitTypeId,
  resolveSplitPosterUnitPrice,
} from '../../../src/lib/split-poster-pricing';
import { WALL_CUSTOM_UPLOAD_FEE } from '../../../src/lib/wall-studio/pricing-constants';
import {
  finalizeOmniwareCallback,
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
        productSlug: z.string().optional(),
        productName: z.string().optional(),
        name: z.string().optional(),
        variantId: z.string().optional(),
        variantName: z.string().optional(),
        quantity: z.number().int().positive().default(1),
        price: z.number().nonnegative().optional(),
        size: z.string().nullable().optional(),
        image: z.string().optional(),
        imageUrl: z.string().optional(),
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

  const sessionId = body.sessionId || c.req.header('x-cart-session') || 'guest-default';
  const actor = await getActorFromRequest(c.req.header('authorization'));

  if (Array.isArray(body.items) && body.items.length > 0) {
    // Authoritatively sync client checkout bag onto session cart so qty/removals never go stale.
    await clearCart(sessionId);
    const livePrices = await getLivePricesPayload().catch(() => null);
    for (const item of body.items) {
      const resolvedName =
        item.productName ||
        item.name ||
        livePrices?.names?.[item.productId] ||
        item.productId;
      const sizeKey = item.size || 'Standard';
      const cust = (item.customization || null) as Record<string, unknown> | null;
      const garmentKey =
        normalizeGarmentId(
          (typeof cust?.garmentId === 'string' && cust.garmentId) ||
            PLAIN_PRODUCT_TO_GARMENT[item.productId] ||
            undefined,
        ) || null;
      const artworkCount = Array.isArray(cust?.layers)
        ? cust.layers.length
        : typeof cust?.customArtworkCount === 'number'
          ? cust.customArtworkCount
          : Array.isArray(cust?.uploadedArtworks)
            ? cust.uploadedArtworks.length
            : 0;

      let resolvedPrice = typeof item.price === 'number' && item.price > 0 ? item.price : 639;
      if (livePrices) {
        if (item.productId.startsWith('design-') && garmentKey) {
          const rawDesignPrice =
            (item.size && typeof livePrices.sizes?.[item.productId]?.[item.size] === 'number'
              ? livePrices.sizes[item.productId][item.size]
              : undefined) ??
            (typeof livePrices.products?.[item.productId] === 'number'
              ? livePrices.products[item.productId]
              : 0);
          if (rawDesignPrice === 1) {
            resolvedPrice = 1;
          } else {
            const garmentBase = getGarmentSizePrice(garmentKey, item.size, livePrices.garments);
            const fee = getArtworkCharge(garmentKey, artworkCount, { curated: true });
            resolvedPrice = Math.max(rawDesignPrice || 0, garmentBase) + fee;
          }
        } else if (
          garmentKey &&
          (item.productId === 'clothing-mockup' || Boolean(PLAIN_PRODUCT_TO_GARMENT[item.productId]))
        ) {
          const base = getGarmentSizePrice(garmentKey, item.size, livePrices.garments);
          const curated = Boolean(cust?.designId && !cust?.isPlain);
          resolvedPrice = base + getArtworkCharge(garmentKey, artworkCount, { curated });
        } else if (
          Boolean(cust?.isWallProduct) ||
          item.productId.startsWith('wall_') ||
          item.productId.startsWith('prebuilt_')
        ) {
          const layoutSlug =
            typeof cust?.layoutSlug === 'string' ? cust.layoutSlug : '';
          const layoutId = typeof cust?.layoutId === 'string' ? cust.layoutId : '';
          const wallBasePrice =
            (layoutSlug && typeof livePrices.wallLayouts?.[layoutSlug] === 'number'
              ? livePrices.wallLayouts[layoutSlug]
              : undefined) ??
            (layoutId && typeof livePrices.wallLayouts?.[layoutId] === 'number'
              ? livePrices.wallLayouts[layoutId]
              : undefined) ??
            (typeof livePrices.products?.[item.productId] === 'number'
              ? livePrices.products[item.productId]
              : undefined);
          if (typeof wallBasePrice === 'number' && wallBasePrice > 0) {
            const uploadCount =
              typeof cust?.customUploadCount === 'number'
                ? Math.max(0, Math.round(cust.customUploadCount))
                : 0;
            const uploadSurcharge =
              uploadCount > 0
                ? uploadCount * WALL_CUSTOM_UPLOAD_FEE
                : typeof cust?.customUploadSurcharge === 'number'
                  ? Math.max(0, Math.round(cust.customUploadSurcharge))
                  : 0;
            resolvedPrice = wallBasePrice + uploadSurcharge;
          }
        } else if (item.productId.startsWith('poster_')) {
          const variantList = Array.isArray(livePrices.variants?.[item.productId])
            ? livePrices.variants[item.productId]
            : [];
          const matchedVar = variantList.find(
            (v: any) =>
              v.id === item.variantId ||
              (item.variantName && v.name?.toLowerCase() === item.variantName.toLowerCase()),
          );
          resolvedPrice = resolvePosterUnitPrice({
            sizePrices: livePrices.sizes?.[item.productId],
            basePrice: livePrices.products?.[item.productId],
            variantPrice: matchedVar?.price,
            variantId: item.variantId,
            variantName: item.variantName || matchedVar?.name,
            size: item.size,
            isSinglePoster: true,
          });
        } else if (
          Boolean(cust?.isSplitPoster) ||
          item.productId.startsWith('split_') ||
          item.productId.startsWith('prod_split_')
        ) {
          const grid = cust?.gridConfig as { cols?: number; rows?: number } | undefined;
          const variantList = Array.isArray(livePrices.variants?.[item.productId])
            ? livePrices.variants[item.productId]
            : [];
          const splitTypeId = inferSplitTypeId({
            splitTypeId: typeof cust?.splitTypeId === 'string' ? cust.splitTypeId : undefined,
            layoutStyle: typeof cust?.layoutStyle === 'string' ? cust.layoutStyle : undefined,
            orientation: typeof cust?.orientation === 'string' ? cust.orientation : undefined,
            panelCount: typeof cust?.panelCount === 'number' ? cust.panelCount : undefined,
            cols: typeof grid?.cols === 'number' ? grid.cols : undefined,
            rows: typeof grid?.rows === 'number' ? grid.rows : undefined,
            productId: item.productId,
            productSlug: item.productSlug,
          });
          const splitVariantPrice = findMatchingSplitVariantPrice(
            variantList,
            splitTypeId,
            typeof cust?.finish === 'string' ? cust.finish : item.variantName,
            item.variantId,
          );
          resolvedPrice = resolveSplitPosterUnitPrice({
            splitTypeId,
            layoutStyle: typeof cust?.layoutStyle === 'string' ? cust.layoutStyle : undefined,
            orientation: typeof cust?.orientation === 'string' ? cust.orientation : undefined,
            panelCount: typeof cust?.panelCount === 'number' ? cust.panelCount : undefined,
            cols: typeof grid?.cols === 'number' ? grid.cols : undefined,
            rows: typeof grid?.rows === 'number' ? grid.rows : undefined,
            finish: typeof cust?.finish === 'string' ? cust.finish : undefined,
            variantId: item.variantId,
            variantName: item.variantName,
            productId: item.productId,
            productSlug: item.productSlug,
            variantPrice: splitVariantPrice,
            adminBasePrice: livePrices.products?.[item.productId],
          });
        } else if (!cust) {
          const nonCustomLivePrice =
            (item.size && livePrices.sizes?.[item.productId]?.[item.size]) ??
            livePrices.products?.[item.productId];
          if (typeof nonCustomLivePrice === 'number' && nonCustomLivePrice > 0) {
            resolvedPrice = nonCustomLivePrice;
          }
        }
      }

      await addItemToCart({
        sessionId,
        productId: item.productId,
        productSlug: item.productSlug || item.productId,
        productName: resolvedName,
        variantId: item.variantId || 'default',
        variantName: item.variantName || item.variantId || 'Standard',
        size: sizeKey,
        unitPrice: Math.max(1, Math.round(resolvedPrice)),
        quantity: Math.max(1, Math.round(item.quantity || 1)),
        imageUrl: item.imageUrl || item.image || '',
        customization: cust,
      });
    }
  }

  try {
    const result = await initiateCheckout({
      sessionId,
      userId: actor?.id ?? null,
      supabaseUserId: actor?.supabaseId ?? null,
      couponCode: body.couponCode,
      returnUrlBase: body.returnUrlBase,
      customer,
    });
    return c.json(
      {
        ok: true,
        success: true,
        orderId: result.publicOrderId,
        ...result,
      },
      201,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Checkout failed';
    const status = /not configured/i.test(message) ? 503 : 400;
    return c.json({ ok: false, success: false, message, error: message }, status);
  }
});

const verifySchema = z
  .object({
    orderId: z.string().min(1).optional(),
    cashfreeOrderId: z.string().min(1).optional(),
    razorpay_order_id: z.string().optional(),
    razorpay_payment_id: z.string().optional(),
    razorpay_signature: z.string().optional(),
    razorpayOrderId: z.string().optional(),
    razorpayPaymentId: z.string().optional(),
    razorpaySignature: z.string().optional(),
  })
  .refine((data) => Boolean(data.orderId || data.cashfreeOrderId), {
    message: 'orderId or cashfreeOrderId is required',
  });

async function handleVerify(payload: z.infer<typeof verifySchema>) {
  const result = await verifyAndFinalizePayment({
    orderId: payload.orderId || payload.cashfreeOrderId || '',
    cashfreeOrderId: payload.cashfreeOrderId,
    razorpayOrderId: payload.razorpay_order_id || payload.razorpayOrderId,
    razorpayPaymentId: payload.razorpay_payment_id || payload.razorpayPaymentId,
    razorpaySignature: payload.razorpay_signature || payload.razorpaySignature,
  });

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

checkoutRouter.post('/payments/verify', zValidator('json', verifySchema), async (c) => {
  try {
    return c.json(await handleVerify(c.req.valid('json')));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Payment verification failed';
    return c.json({ ok: false, success: false, status: 'failed', message, error: message }, 400);
  }
});

checkoutRouter.post('/verify-payment', zValidator('json', verifySchema), async (c) => {
  try {
    return c.json(await handleVerify(c.req.valid('json')));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Payment verification failed';
    return c.json({ ok: false, success: false, status: 'failed', message, error: message }, 400);
  }
});

async function handleOmniwareReturn(rawParams: Record<string, string>) {
  const qs = new URLSearchParams();
  try {
    const result = await finalizeOmniwareCallback(rawParams);
    qs.set('order_id', result.orderId);
    qs.set('payment_status', result.paymentStatus);
    if (result.transactionId) qs.set('transaction_id', result.transactionId);
    if (result.paymentStatus !== 'paid' && result.responseMessage) {
      qs.set('message', result.responseMessage);
    }
  } catch (err) {
    const orderId = String(rawParams.order_id || '').trim();
    if (orderId) qs.set('order_id', orderId);
    qs.set('payment_status', 'failed');
    qs.set('message', err instanceof Error ? err.message : 'Payment verification failed');
  }
  return `/payment/status?${qs.toString()}`;
}

checkoutRouter.post('/payments/omniware/return', async (c) => {
  const body = await c.req.parseBody();
  const params: Record<string, string> = {};
  for (const [key, val] of Object.entries(body)) {
    if (typeof val === 'string') params[key] = val;
  }
  const redirectPath = await handleOmniwareReturn(params);
  return c.redirect(redirectPath, 302);
});

checkoutRouter.get('/payments/omniware/return', async (c) => {
  const params = c.req.query();
  const redirectPath = await handleOmniwareReturn(params);
  return c.redirect(redirectPath, 302);
});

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
