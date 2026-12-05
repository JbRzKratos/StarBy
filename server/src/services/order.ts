import { eq } from 'drizzle-orm';
import { db } from '../db';
import { orderItems, orders, type ShippingAddressJson } from '../db/schema';
import { clearCart, getCartWithItems } from './cart';
import { createCashfreeOrder, fetchCashfreeOrderStatus } from './cashfree';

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
  customer: ShippingAddressJson;
  couponCode?: string;
  returnUrlBase: string;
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
      paymentProvider: 'cashfree',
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

  const returnUrl = `${input.returnUrlBase.replace(/\/+$/, '')}/payment/status?order_id=${encodeURIComponent(publicOrderId)}`;

  const cfOrder = await createCashfreeOrder({
    order_id: publicOrderId,
    order_amount: finalTotal,
    order_currency: 'INR',
    customer_details: {
      customer_id: input.sessionId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'guest',
      customer_name: input.customer.name,
      customer_email: input.customer.email,
      customer_phone: input.customer.phone,
    },
    order_meta: {
      return_url: returnUrl,
    },
    order_note: `Fregoro Studios Order ${publicOrderId}`,
  });

  await db
    .update(orders)
    .set({
      cfOrderId: cfOrder.cf_order_id,
      paymentSessionId: cfOrder.payment_session_id,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, createdOrder.id));

  return {
    publicOrderId,
    total: finalTotal,
    discount,
    currency: 'INR',
    paymentSessionId: cfOrder.payment_session_id,
    cfOrderId: cfOrder.cf_order_id,
    environment: cfOrder.environment,
  };
}

export async function verifyAndFinalizePayment(publicOrderId: string) {
  const existing = await db
    .select()
    .from(orders)
    .where(eq(orders.publicOrderId, publicOrderId))
    .limit(1);

  const order = existing[0];
  if (!order) {
    throw new Error('Order not found.');
  }

  if (order.paymentStatus === 'paid') {
    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));
    return { order, items };
  }

  const cfStatus = await fetchCashfreeOrderStatus(publicOrderId);

  const isPaid = cfStatus.order_status === 'PAID';
  const isFailed =
    cfStatus.order_status === 'EXPIRED' || cfStatus.order_status === 'TERMINATED';

  const [updated] = await db
    .update(orders)
    .set({
      paymentStatus: isPaid ? 'paid' : isFailed ? 'failed' : 'pending',
      orderStatus: isPaid ? 'placed' : isFailed ? 'cancelled' : 'pending_payment',
      cfPaymentId: cfStatus.cf_payment_id ?? order.cfPaymentId,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, order.id))
    .returning();

  if (isPaid) {
    await clearCart(order.sessionId);
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  return { order: updated, items };
}

export async function getOrderByPublicId(publicOrderId: string) {
  const existing = await db
    .select()
    .from(orders)
    .where(eq(orders.publicOrderId, publicOrderId))
    .limit(1);

  if (!existing[0]) return null;

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, existing[0].id));

  return { order: existing[0], items };
}
