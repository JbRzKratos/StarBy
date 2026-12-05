import { Hono } from 'hono';
import { eq, or } from 'drizzle-orm';
import { db } from '../db';
import { orders, orderItems, users } from '../db/schema';
import { getUserFromRequest, isSuperAdminEmail } from './auth';
import { verifyInvoiceToken } from '../services/invoice-token';
import { generateInvoicePdf } from '../services/invoice';
import { generateShippingLabelPdf } from '../services/shipping-label';

export const ordersPdfRouter = new Hono();

async function resolveOrderWithAccess(c: any, rawId: string) {
  const numId = Number(rawId);
  const found = await db
    .select()
    .from(orders)
    .where(
      Number.isFinite(numId)
        ? or(eq(orders.id, numId), eq(orders.publicOrderId, rawId))
        : eq(orders.publicOrderId, rawId),
    )
    .limit(1);

  if (!found[0]) return { error: 'Order not found', status: 404 as const };
  const order = found[0];

  const [items, ownerRows] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    order.userId
      ? db
          .select({ id: users.id, fullName: users.fullName, email: users.email, phone: users.phone })
          .from(users)
          .where(eq(users.id, order.userId))
          .limit(1)
      : Promise.resolve([]),
  ]);

  const user = await getUserFromRequest(c.req.header('authorization'));
  const qEmail = (c.req.query('email') || '').toLowerCase().trim();
  const qToken = c.req.query('token');
  const orderEmail = (order.shippingAddress?.email || order.customerEmail || '').toLowerCase().trim();

  const isEmailLinkValid = Boolean(
    qEmail &&
      orderEmail &&
      qEmail === orderEmail &&
      verifyInvoiceToken(rawId, qEmail, qToken),
  );
  const isOwner = Boolean(user && order.userId && user.id === order.userId);
  const isStaff = Boolean(user && (isSuperAdminEmail(user.email) || user.role === 'STAFF' || user.role === 'ADMIN'));

  if (!isOwner && !isStaff && !isEmailLinkValid) {
    return { error: 'Unauthorized', status: 401 as const };
  }

  return {
    order,
    items,
    owner: ownerRows[0] || {
      fullName: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone,
    },
  };
}

ordersPdfRouter.get('/orders/:id/invoice', async (c) => {
  const rawId = c.req.param('id');
  const resolved = await resolveOrderWithAccess(c, rawId);
  if ('error' in resolved) {
    return c.text(resolved.error || 'Unauthorized', resolved.status);
  }

  const { order, items, owner } = resolved;
  const format = c.req.query('format') === 'a4' ? 'a4' : 'thermal';
  const disposition = c.req.query('print') === '1' ? 'inline' : 'attachment';

  const pdfBuffer = await generateInvoicePdf(
    {
      id: String(order.id),
      publicOrderId: order.publicOrderId,
      invoiceNumber: order.invoiceNumber,
      createdAt: order.createdAt,
      shippingAddress: order.shippingAddress,
      user: owner,
      items: items.map((it) => ({
        productId: it.productId,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        totalPrice: it.totalPrice,
        productNameSnapshot: it.productName,
        variant: it.variantName,
        size: it.size,
        customization: it.customization,
      })),
      discount: order.discount,
      couponCode: order.couponCode,
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      tax: order.tax,
      total: order.total,
      paymentProvider: order.paymentProvider,
      paymentStatus: order.paymentStatus,
      paymentGatewayPaymentId: order.cfPaymentId,
      carrier: order.carrier,
      trackingNumber: order.trackingNumber,
      status: order.orderStatus,
    },
    { format },
  );

  return new Response(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="invoice-${order.publicOrderId || order.id}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
});

ordersPdfRouter.get('/orders/:id/shipping-label', async (c) => {
  const rawId = c.req.param('id');
  const resolved = await resolveOrderWithAccess(c, rawId);
  if ('error' in resolved) {
    return c.text(resolved.error || 'Unauthorized', resolved.status);
  }

  const { order, items, owner } = resolved;
  const disposition = c.req.query('download') === '1' ? 'attachment' : 'inline';

  const pdfBuffer = await generateShippingLabelPdf({
    id: String(order.id),
    publicOrderId: order.publicOrderId,
    createdAt: order.createdAt,
    shippingAddress: order.shippingAddress,
    user: owner,
    items: items.map((it) => ({ quantity: it.quantity })),
    total: order.total,
    paymentProvider: order.paymentProvider,
    paymentStatus: order.paymentStatus,
    carrier: order.carrier,
    trackingNumber: order.trackingNumber,
  });

  return new Response(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="shipping-label-${order.publicOrderId || order.id}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
});
