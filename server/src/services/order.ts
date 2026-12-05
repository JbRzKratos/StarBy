import { eq } from 'drizzle-orm';
import { db, getPostgresSql } from '../db';
import { orderItems, orders, type ShippingAddressJson } from '../db/schema';
import { clearCart, getCartWithItems } from './cart';
import {
  createRazorpayOrder,
  fetchRazorpayOrderStatus,
  verifyRazorpayPaymentSignature,
} from './razorpay';

function generatePublicOrderId() {
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  const num = Math.floor(10000 + Math.random() * 90000);
  return `FRG-${year}-${num}${rand}`;
}

export function calculateCouponDiscount(couponCode: string | undefined, subtotal: number) {
  const code = couponCode?.trim().toUpperCase();
  if (!code) return { code: null as string | null, discount: 0 };
  if (code === 'FREGORO10') {
    return { code, discount: Math.round(subtotal * 0.1) };
  }
  if (code === 'WELCOME100' && subtotal >= 699) {
    return { code, discount: 100 };
  }
  return { code: null, discount: 0 };
}

export interface CheckoutInput {
  sessionId: string;
  userId?: number | null;
  supabaseUserId?: string | null;
  customer: ShippingAddressJson;
  couponCode?: string;
}

export async function initiateCheckout(input: CheckoutInput) {
  const cart = await getCartWithItems(input.sessionId);

  if (!cart.items.length) {
    throw new Error('Your cart is empty.');
  }

  const { code: appliedCoupon, discount } = calculateCouponDiscount(
    input.couponCode,
    cart.subtotal,
  );
  const finalTotal = Math.max(1, cart.total - discount);
  const publicOrderId = generatePublicOrderId();

  const [createdOrder] = await db
    .insert(orders)
    .values({
      publicOrderId,
      sessionId: input.sessionId,
      userId: input.userId ?? null,
      customerName: input.customer.name,
      customerEmail: input.customer.email,
      customerPhone: input.customer.phone,
      shippingAddress: input.customer,
      couponCode: appliedCoupon,
      discount,
      subtotal: cart.subtotal,
      shippingFee: cart.shippingFee,
      total: finalTotal,
      currency: 'INR',
      paymentProvider: 'razorpay',
      paymentStatus: 'pending',
      orderStatus: 'pending_payment',
    })
    .returning();

  await db.insert(orderItems).values(
    cart.items.map((item) => ({
      orderId: createdOrder.id,
      productId: item.productId,
      productSlug: item.productSlug,
      productName: item.productName,
      variantId: item.variantId,
      variantName: item.variantName,
      size: item.size,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      totalPrice: item.unitPrice * item.quantity,
      imageUrl: item.imageUrl,
      customization: item.customization ?? null,
    })),
  );

  const rzpOrder = await createRazorpayOrder({
    amountInInr: finalTotal,
    currency: 'INR',
    receipt: publicOrderId,
    notes: {
      publicOrderId,
      customerEmail: input.customer.email,
      customerName: input.customer.name,
    },
  });

  await db
    .update(orders)
    .set({
      cfOrderId: rzpOrder.id,
      paymentSessionId: rzpOrder.id,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, createdOrder.id));

  // Mirror to Supabase Postgres when DATABASE_URL is configured
  const sql = getPostgresSql();
  if (sql) {
    try {
      const pgOrderId = `ord_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      await sql`
        INSERT INTO public."Order" (
          id, "userId", total, status, "paymentStatus", "shippingAddress",
          "couponCode", discount, "shippingMethod", currency,
          "paymentGatewayOrderId", "paymentProvider", "publicOrderId",
          "shippingFee", subtotal, tax, "createdAt", "updatedAt"
        ) VALUES (
          ${pgOrderId}, ${input.supabaseUserId || null}, ${finalTotal},
          'pending_payment', 'pending', ${JSON.stringify(input.customer)}::jsonb,
          ${appliedCoupon}, ${discount}, 'standard', 'INR',
          ${rzpOrder.id}, 'razorpay', ${publicOrderId},
          ${cart.shippingFee}, ${cart.subtotal}, 0, NOW(), NOW()
        )
      `;
      for (const item of cart.items) {
        const pgItemId = `oi_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
        await sql`
          INSERT INTO public."OrderItem" (
            id, "orderId", "productId", "variantId", quantity, price, size,
            customization, "productNameSnapshot", "skuSnapshot", "totalPrice", "unitPrice", "createdAt"
          ) VALUES (
            ${pgItemId}, ${pgOrderId}, ${item.productId}, ${item.variantId || null},
            ${item.quantity}, ${item.unitPrice}, ${item.size || 'Standard'},
            ${JSON.stringify(item.customization || {})}::jsonb,
            ${item.productName}, ${item.variantName || null},
            ${item.unitPrice * item.quantity}, ${item.unitPrice}, NOW()
          )
        `;
      }
    } catch (err) {
      console.warn('[Order] Supabase Postgres order sync skipped:', err);
    }
  }

  return {
    publicOrderId,
    razorpayOrderId: rzpOrder.id,
    razorpayKeyId: rzpOrder.keyId,
    amount: rzpOrder.amount,
    total: finalTotal,
    discount,
    currency: rzpOrder.currency,
    mode: rzpOrder.mode,
    customer: {
      name: input.customer.name,
      email: input.customer.email,
      contact: input.customer.phone,
    },
  };
}

export async function verifyAndFinalizePayment(params: {
  orderId: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}) {
  const existing = await db
    .select()
    .from(orders)
    .where(eq(orders.publicOrderId, params.orderId))
    .limit(1);

  const order = existing[0];
  if (!order) {
    throw new Error('Order not found.');
  }

  if (order.paymentStatus === 'paid') {
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    return { order, items };
  }

  let isPaid = false;
  let isFailed = false;
  let resolvedPaymentId: string | null = params.razorpayPaymentId || null;

  if (params.razorpayOrderId && params.razorpayPaymentId && params.razorpaySignature) {
    const validSig = verifyRazorpayPaymentSignature({
      razorpayOrderId: params.razorpayOrderId,
      razorpayPaymentId: params.razorpayPaymentId,
      razorpaySignature: params.razorpaySignature,
    });
    if (!validSig) {
      throw new Error('Invalid Razorpay payment signature.');
    }
    isPaid = true;
  } else {
    const gatewayOrderId = params.razorpayOrderId || order.cfOrderId || '';
    if (gatewayOrderId) {
      const rzpStatus = await fetchRazorpayOrderStatus(gatewayOrderId);
      isPaid = rzpStatus.status === 'paid';
      isFailed = rzpStatus.status === 'failed' || rzpStatus.status === 'expired';
      if (rzpStatus.paymentId) resolvedPaymentId = rzpStatus.paymentId;
    }
  }

  const nextPaymentStatus = isPaid ? 'paid' : isFailed ? 'failed' : 'pending';
  const nextOrderStatus = isPaid ? 'placed' : isFailed ? 'cancelled' : 'pending_payment';

  const [updated] = await db
    .update(orders)
    .set({
      paymentStatus: nextPaymentStatus,
      orderStatus: nextOrderStatus,
      cfPaymentId: resolvedPaymentId ?? order.cfPaymentId,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, order.id))
    .returning();

  const sql = getPostgresSql();
  if (sql) {
    try {
      await sql`
        UPDATE public."Order"
        SET "paymentStatus" = ${nextPaymentStatus},
            status = ${nextOrderStatus},
            "paymentGatewayPaymentId" = COALESCE(${resolvedPaymentId}, "paymentGatewayPaymentId"),
            "updatedAt" = NOW()
        WHERE "publicOrderId" = ${order.publicOrderId}
      `;
    } catch (err) {
      console.warn('[Order] Supabase Postgres payment update skipped:', err);
    }
  }

  if (isPaid) {
    await clearCart(order.sessionId);
  }

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  return { order: updated, items };
}

export async function getOrderByPublicId(publicOrderId: string) {
  const existing = await db
    .select()
    .from(orders)
    .where(eq(orders.publicOrderId, publicOrderId))
    .limit(1);

  if (existing[0]) {
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, existing[0].id));
    return { order: existing[0], items };
  }

  const sql = getPostgresSql();
  if (!sql) return null;

  const pgRows = await sql`
    SELECT * FROM public."Order" WHERE "publicOrderId" = ${publicOrderId} LIMIT 1
  `;
  const pgOrder = pgRows[0];
  if (!pgOrder) return null;

  const pgItems = await sql`
    SELECT * FROM public."OrderItem" WHERE "orderId" = ${pgOrder.id}
  `;
  const addr = (pgOrder.shippingAddress || {}) as ShippingAddressJson;
  return {
    order: {
      id: String(pgOrder.id),
      publicOrderId: String(pgOrder.publicOrderId),
      customerName: addr.name || 'Customer',
      customerEmail: addr.email || '',
      customerPhone: addr.phone || '',
      shippingAddress: addr,
      couponCode: pgOrder.couponCode || null,
      discount: Number(pgOrder.discount || 0),
      subtotal: Number(pgOrder.subtotal || 0),
      shippingFee: Number(pgOrder.shippingFee || 0),
      total: Number(pgOrder.total || 0),
      currency: String(pgOrder.currency || 'INR'),
      paymentProvider: String(pgOrder.paymentProvider || 'razorpay'),
      paymentStatus: String(pgOrder.paymentStatus || 'pending'),
      orderStatus: String(pgOrder.status || 'placed'),
      shippingMethod: String(pgOrder.shippingMethod || 'standard'),
      carrier: pgOrder.carrier || null,
      trackingNumber: pgOrder.trackingNumber || null,
      trackingUrl: pgOrder.trackingUrl || null,
      tax: Number(pgOrder.tax || 0),
      createdAt: pgOrder.createdAt,
    },
    items: pgItems.map((it) => ({
      id: String(it.id),
      productId: String(it.productId || ''),
      productName: String(it.productNameSnapshot || 'Product'),
      variantName: String(it.skuSnapshot || ''),
      size: String(it.size || 'Standard'),
      unitPrice: Number(it.unitPrice ?? it.price ?? 0),
      quantity: Number(it.quantity || 1),
      totalPrice: Number(it.totalPrice ?? it.price ?? 0),
      customization: it.customization || null,
    })),
  };
}
