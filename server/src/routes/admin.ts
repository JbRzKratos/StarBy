import { Hono } from 'hono';
import { and, desc, eq, gte, inArray, or, sql } from 'drizzle-orm';
import { db } from '../db';
import {
  bulkOrderArtworks,
  bulkOrderMessages,
  bulkOrderQuotes,
  bulkOrderRequests,
  bulkOrderStatusHistory,
  categories,
  contactSubmissions,
  coupons,
  emailEvents,
  limitedEditions,
  limitedEditionStock,
  magazineTemplates,
  orderItems,
  orders,
  orderStatusHistory,
  products,
  productVariants,
  savedMagazines,
  shippingZones,
  storeSettings,
  uploadedAssets,
  users,
  wallLayouts,
} from '../db/schema';
import { getUserFromRequest, isSuperAdminEmail } from './auth';
import { getR2StorageUsage, isR2Configured } from '../services/r2';
import {
  retryEmailEvent,
  sendBulkOrderEmails,
  sendContactEmails,
  sendOrderStatusUpdateEmail,
} from '../services/email';
import { MAGAZINE_TEMPLATE_CATALOG } from '../../../src/data/magazineTemplates/catalog';
import { getPostgresSql, resetPostgresSql } from '../db';
import { handlePostgresAdminApi } from '../services/admin';

export const adminRouter = new Hono();

async function getStaff(c: { req: { header: (name: string) => string | undefined } }) {
  const user = await getUserFromRequest(c.req.header('authorization'));
  if (!user) return null;
  if (!user.isAdmin && !user.isStaff && !isSuperAdminEmail(user.email)) return null;
  return user;
}

async function getAdmin(c: { req: { header: (name: string) => string | undefined } }) {
  const user = await getUserFromRequest(c.req.header('authorization'));
  if (!user) return null;
  if (!user.isAdmin && !isSuperAdminEmail(user.email)) return null;
  return user;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const aKeys = Object.keys(a as Record<string, unknown>);
  const bKeys = Object.keys(b as Record<string, unknown>);
  if (aKeys.length !== bKeys.length) return false;
  return aKeys.every((k) =>
    deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
  );
}

function normalizeSizeMap(val: unknown): Record<string, unknown> | null {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    out[k.trim().toUpperCase()] = v;
  }
  return out;
}

function formatPaymentProvider(provider?: string | null) {
  if (!provider) return 'Cashfree';
  const low = provider.toLowerCase();
  if (low.includes('cashfree')) return 'Cashfree';
  if (low.includes('razorpay')) return 'Razorpay';
  if (low.includes('cod')) return 'Cash on Delivery';
  return provider;
}

// ── Auth Check ────────────────────────────────────────────────────────────────

adminRouter.get('/me', async (c) => {
  const staff = await getStaff(c);
  if (!staff) {
    return c.json({ ok: false, error: 'Unauthorized: Staff or Admin access required' }, 401);
  }
  return c.json({ ok: true, user: staff });
});

adminRouter.use('*', async (c, next) => {
  if (!getPostgresSql() || c.req.path === '/api/admin/me') {
    return next();
  }
  const staff = await getStaff(c);
  const relPath = c.req.path.replace(/^\/api\//, '').replace(/\/+$/, '');
  try {
    const res = await handlePostgresAdminApi({
      path: relPath,
      method: c.req.method.toUpperCase(),
      actor: staff,
      readJson: () => c.req.json().catch(() => null),
    });
    if (res) {
      return c.json(res.body as Record<string, unknown>, res.status as 200);
    }
  } catch (err) {
    resetPostgresSql();
    return c.json(
      { ok: false, error: err instanceof Error ? err.message : 'Supabase database error' },
      502,
    );
  }
  return next();
});

// ── Dashboard & Analytics ─────────────────────────────────────────────────────

adminRouter.get('/dashboard', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

  const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
  const paidStatuses = new Set(['paid', 'completed']);
  const paidOrders = allOrders.filter((o) => paidStatuses.has(o.paymentStatus));

  const totalOrders = allOrders.length;
  const totalRevenue = paidOrders.reduce((s, o) => s + (o.total || 0), 0);
  const ordersToday = allOrders.filter((o) => o.createdAt >= todayStart).length;
  const aov = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

  const custCountRes = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .where(eq(users.role, 'CUSTOMER'));
  const totalCustomers = custCountRes[0]?.count ?? 0;

  const recent = allOrders.slice(0, 10);
  const recentOrderIds = recent.map((o) => o.id);
  const recentItems =
    recentOrderIds.length > 0
      ? await db.select().from(orderItems).where(inArray(orderItems.orderId, recentOrderIds))
      : [];

  const recentOrders = recent.map((o) => ({
    id: String(o.id),
    publicOrderId: o.publicOrderId,
    customerName: o.customerName || o.shippingAddress?.name || 'Customer',
    customerEmail: o.customerEmail || o.shippingAddress?.email || '—',
    customerPhone: o.customerPhone || o.shippingAddress?.phone || '—',
    shippingAddress: o.shippingAddress,
    total: o.total,
    status: o.orderStatus,
    paymentStatus: o.paymentStatus,
    paymentProvider: formatPaymentProvider(o.paymentProvider),
    createdAt: o.createdAt.toISOString(),
    itemCount: recentItems
      .filter((i) => i.orderId === o.id)
      .reduce((acc, i) => acc + (i.quantity || 1), 0),
  }));

  const revenueData90d = paidOrders
    .filter((o) => o.createdAt >= ninetyDaysAgo)
    .map((o) => ({ total: o.total, date: o.createdAt.toISOString() }));

  // Top products in last 30d
  const paid30Ids = paidOrders.filter((o) => o.createdAt >= thirtyDaysAgo).map((o) => o.id);
  const soldItems30 =
    paid30Ids.length > 0
      ? await db.select().from(orderItems).where(inArray(orderItems.orderId, paid30Ids))
      : [];

  const salesByProduct = new Map<string, { name: string; units: number }>();
  for (const item of soldItems30) {
    const prev = salesByProduct.get(item.productId) || { name: item.productName, units: 0 };
    prev.units += item.quantity || 1;
    salesByProduct.set(item.productId, prev);
  }
  const topProducts = Array.from(salesByProduct.entries())
    .sort((a, b) => b[1].units - a[1].units)
    .slice(0, 5)
    .map(([id, v]) => ({ id, name: v.name, unitsSold: v.units }));

  const lowStockRows = await db
    .select({
      id: productVariants.id,
      name: productVariants.name,
      color: productVariants.color,
      stockQuantity: productVariants.stockQuantity,
      inStock: productVariants.inStock,
      productId: products.id,
      productName: products.name,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(or(eq(productVariants.inStock, false), sql`${productVariants.stockQuantity} <= 5`))
    .limit(10);

  const lowStockVariants = lowStockRows.map((v) => ({
    id: v.id,
    name: v.name,
    color: v.color,
    stockQuantity: v.stockQuantity,
    inStock: v.inStock,
    product: { id: v.productId, name: v.productName },
  }));

  return c.json({
    stats: { totalRevenue, ordersToday, totalCustomers, totalOrders, aov },
    recentOrders,
    revenueData90d,
    topProducts,
    lowStockVariants,
  });
});

adminRouter.get('/analytics', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const paid30 = await db
    .select()
    .from(orders)
    .where(
      and(
        gte(orders.createdAt, thirtyDaysAgo),
        inArray(orders.paymentStatus, ['paid', 'completed']),
      ),
    );

  const totalRevenue30d = paid30.reduce((s, o) => s + (o.total || 0), 0);
  const totalOrders30d = paid30.length;
  const avgOrderValue = totalOrders30d > 0 ? totalRevenue30d / totalOrders30d : 0;

  const dailyMap = new Map<string, number>();
  for (let d = 29; d >= 0; d--) {
    const dt = new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
    dailyMap.set(dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), 0);
  }
  for (const o of paid30) {
    const label = o.createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    dailyMap.set(label, (dailyMap.get(label) || 0) + (o.total || 0));
  }
  const chartData = Array.from(dailyMap.entries()).map(([date, revenue]) => ({ date, revenue }));

  const paidIds = paid30.map((o) => o.id);
  const soldItems =
    paidIds.length > 0
      ? await db.select().from(orderItems).where(inArray(orderItems.orderId, paidIds))
      : [];
  const sellerMap = new Map<string, number>();
  for (const it of soldItems) {
    sellerMap.set(it.productName, (sellerMap.get(it.productName) || 0) + (it.quantity || 1));
  }
  const topSellers = Array.from(sellerMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, unitsSold]) => ({ name, unitsSold }));

  return c.json({ totalRevenue30d, totalOrders30d, avgOrderValue, chartData, topSellers });
});

// ── Storage Stats / Download / Clear ──────────────────────────────────────────

adminRouter.get('/storage/stats', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);

  const R2_MAX_BYTES = 10 * 1024 * 1024 * 1024;
  const DB_MAX_BYTES = 500 * 1024 * 1024;

  const [orderCountRes, productCountRes, userCountRes, assetRows] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(orders),
    db.select({ count: sql<number>`count(*)::int` }).from(products),
    db.select({ count: sql<number>`count(*)::int` }).from(users),
    db.select({ len: sql<number>`coalesce(sum(length(data_url)), 0)::int` }).from(uploadedAssets),
  ]);

  const dbBytes = Math.max(
    1024 * 1024,
    (orderCountRes[0]?.count ?? 0) * 4096 +
      (productCountRes[0]?.count ?? 0) * 8192 +
      (userCountRes[0]?.count ?? 0) * 2048 +
      (assetRows[0]?.len ?? 0),
  );

  // Use real Cloudflare R2 bucket stats when configured; otherwise fallback to DB uploaded assets size
  const r2Usage = isR2Configured() ? await getR2StorageUsage() : null;
  const r2Bytes = r2Usage ? r2Usage.totalBytes : (assetRows[0]?.len ?? 0);
  const r2Count = r2Usage
    ? r2Usage.fileCount
    : ((await db.select({ count: sql<number>`count(*)::int` }).from(uploadedAssets))[0]?.count ?? 0);

  return c.json({
    r2: {
      usedBytes: r2Bytes,
      totalBytes: R2_MAX_BYTES,
      percentage: Math.min(100, Math.max(0.1, Number(((r2Bytes / R2_MAX_BYTES) * 100).toFixed(2)))),
      fileCount: r2Count,
    },
    supabase: {
      usedBytes: dbBytes,
      totalBytes: DB_MAX_BYTES,
      percentage: Math.min(100, Math.max(0.1, Number(((dbBytes / DB_MAX_BYTES) * 100).toFixed(2)))),
    },
  });
});

adminRouter.get('/storage/download', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const target = c.req.query('target') || 'supabase';
  const assets = await db.select().from(uploadedAssets).orderBy(desc(uploadedAssets.createdAt));
  return new Response(JSON.stringify({ target, exportedAt: new Date().toISOString(), assets }, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="starby_${target}_backup.json"`,
    },
  });
});

adminRouter.delete('/storage/clear', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Unauthorized. Only super admin can clear storage.' }, 401);
  await db.delete(uploadedAssets);
  return c.json({ success: true, message: 'Cleared uploaded temporary assets.' });
});

// ── Orders ────────────────────────────────────────────────────────────────────

adminRouter.get('/orders', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);

  const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
  const ids = allOrders.map((o) => o.id);
  const allItems =
    ids.length > 0 ? await db.select().from(orderItems).where(inArray(orderItems.orderId, ids)) : [];

  const mapped = allOrders.map((o) => {
    const items = allItems.filter((i) => i.orderId === o.id);
    const addr = o.shippingAddress || ({} as Record<string, string>);
    return {
      id: String(o.id),
      publicOrderId: o.publicOrderId,
      customerName: o.customerName || addr.name || 'Customer',
      customerEmail: o.customerEmail || addr.email || '—',
      customerPhone: o.customerPhone || addr.phone || '—',
      shippingAddress: {
        name: o.customerName || addr.name || 'Customer',
        street: addr.street || '',
        city: addr.city || '',
        state: addr.state || '',
        zip: addr.zip || '',
        country: addr.country || 'India',
        phone: o.customerPhone || addr.phone || '',
        email: o.customerEmail || addr.email || '',
      },
      status: o.orderStatus,
      paymentStatus: o.paymentStatus,
      paymentProvider: formatPaymentProvider(o.paymentProvider),
      total: o.total,
      itemCount: items.reduce((sum, i) => sum + (i.quantity || 1), 0),
      createdAt: o.createdAt.toISOString(),
      couponCode: o.couponCode,
      discount: o.discount,
      shippingMethod: o.shippingMethod || 'standard',
      carrier: o.carrier,
      trackingNumber: o.trackingNumber,
      trackingUrl: o.trackingUrl,
      items: items.map((i) => ({
        id: String(i.id),
        productName: i.productName,
        quantity: i.quantity,
        size: i.size,
        price: i.unitPrice,
        totalPrice: i.totalPrice,
        artworkUrl:
          (i.customization?.designFileUrl as string | undefined) ||
          (i.customization?.frontDesignFileUrl as string | undefined) ||
          null,
      })),
    };
  });

  return c.json({ orders: mapped });
});

adminRouter.get('/orders/:id', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);

  const rawId = c.req.param('id');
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

  const o = found[0];
  if (!o) return c.json({ error: 'Order not found' }, 404);

  const [items, history, customerRows] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, o.id)),
    db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, o.id))
      .orderBy(desc(orderStatusHistory.createdAt)),
    o.userId ? db.select().from(users).where(eq(users.id, o.userId)).limit(1) : Promise.resolve([]),
  ]);

  const customer = customerRows[0];

  return c.json({
    order: {
      id: String(o.id),
      publicOrderId: o.publicOrderId,
      status: o.orderStatus,
      paymentStatus: o.paymentStatus,
      paymentProvider: formatPaymentProvider(o.paymentProvider),
      paymentGatewayOrderId: o.cfOrderId,
      paymentGatewayPaymentId: o.cfPaymentId,
      subtotal: o.subtotal,
      total: o.total,
      discount: o.discount,
      shippingFee: o.shippingFee,
      tax: o.tax || 0,
      couponCode: o.couponCode,
      shippingMethod: o.shippingMethod || 'standard',
      estimatedDeliveryDate: null,
      carrier: o.carrier,
      trackingNumber: o.trackingNumber,
      trackingUrl: o.trackingUrl,
      internalNotes: o.internalNotes || '',
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
      customer: customer
        ? { id: String(customer.id), name: customer.fullName || customer.email, email: customer.email }
        : null,
      shippingAddress: o.shippingAddress,
      items: items.map((i) => ({
        id: String(i.id),
        productName: i.productName,
        productSlug: i.productSlug,
        variantName: i.variantName,
        variantColor: i.variantName,
        variantColorHex: '#0E0E0F',
        variantImage: i.imageUrl || null,
        quantity: i.quantity,
        price: i.unitPrice,
        size: i.size,
        customization: i.customization,
        orderCustomization: i.customization
          ? {
              designFileUrl: (i.customization.designFileUrl as string) || null,
              previewFileUrl: (i.customization.previewFileUrl as string) || null,
              designFileName: (i.customization.designFileName as string) || null,
              printPosition: (i.customization.printPosition as string) || null,
              printInstructions: (i.customization.printInstructions as string) || null,
              customerNotes: (i.customization.customerNotes as string) || null,
              productionStatus: (i.customization.productionStatus as string) || 'pending',
            }
          : null,
      })),
      statusHistory: history.map((h) => ({
        id: String(h.id),
        oldStatus: h.oldStatus,
        newStatus: h.newStatus,
        changedBy: h.changedBy,
        note: h.note,
        createdAt: h.createdAt.toISOString(),
      })),
    },
  });
});

adminRouter.patch('/orders/:id/status', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const { status, note } = (await c.req.json()) as { status: string; note?: string };
  const rawId = c.req.param('id');
  const numId = Number(rawId);

  const existing = await db
    .select()
    .from(orders)
    .where(Number.isFinite(numId) ? or(eq(orders.id, numId), eq(orders.publicOrderId, rawId)) : eq(orders.publicOrderId, rawId))
    .limit(1);

  if (!existing[0]) return c.json({ error: 'Order not found' }, 404);
  const order = existing[0];

  await db
    .update(orders)
    .set({ orderStatus: status, updatedAt: new Date() })
    .where(eq(orders.id, order.id));

  await db.insert(orderStatusHistory).values({
    orderId: order.id,
    oldStatus: order.orderStatus,
    newStatus: status,
    changedBy: staff.email,
    note: note || `Order status updated to ${status} by admin/staff`,
  });

  if (order.customerEmail) {
    sendOrderStatusUpdateEmail({
      orderId: order.id,
      publicOrderId: order.publicOrderId,
      recipientEmail: order.customerEmail,
      customerName: order.customerName,
      status,
      trackingNumber: order.trackingNumber,
      carrier: order.carrier,
    }).catch(() => {});
  }

  return c.json({ ok: true, status });
});

adminRouter.patch('/orders/:id/notes', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const { notes } = (await c.req.json()) as { notes: string };
  const id = Number(c.req.param('id'));
  await db.update(orders).set({ internalNotes: notes, updatedAt: new Date() }).where(eq(orders.id, id));
  return c.json({ ok: true });
});

adminRouter.patch('/orders/:id/tracking', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const { carrier, trackingNumber, trackingUrl } = (await c.req.json()) as {
    carrier: string;
    trackingNumber: string;
    trackingUrl: string;
  };
  const id = Number(c.req.param('id'));
  const existing = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!existing[0]) return c.json({ error: 'Order not found' }, 404);

  await db
    .update(orders)
    .set({ carrier, trackingNumber, trackingUrl, updatedAt: new Date() })
    .where(eq(orders.id, id));

  await db.insert(orderStatusHistory).values({
    orderId: id,
    oldStatus: existing[0].orderStatus,
    newStatus: existing[0].orderStatus || 'shipped',
    changedBy: staff.email,
    note: `Tracking added: ${carrier || 'Courier'} - ${trackingNumber}`,
  });

  return c.json({ ok: true });
});

// ── Products & Variants ───────────────────────────────────────────────────────

adminRouter.get('/products', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);

  const [allProds, allVariants, allCats] = await Promise.all([
    db.select().from(products).orderBy(desc(products.createdAt)),
    db.select().from(productVariants),
    db.select().from(categories),
  ]);

  const mapped = allProds.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
    variants: allVariants.filter((v) => v.productId === p.id),
  }));

  return c.json({
    products: mapped,
    categories: allCats.map((cat) => ({ slug: cat.slug, name: cat.name })),
  });
});

adminRouter.get('/products/:id', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const id = c.req.param('id');
  const [found, variants, cats] = await Promise.all([
    db.select().from(products).where(eq(products.id, id)).limit(1),
    db.select().from(productVariants).where(eq(productVariants.productId, id)),
    db.select().from(categories),
  ]);
  if (!found[0]) return c.json({ error: 'Product not found' }, 404);
  return c.json({
    product: { ...found[0], createdAt: found[0].createdAt.toISOString(), variants },
    categories: cats.map((cat) => ({ slug: cat.slug, name: cat.name })),
  });
});

adminRouter.post('/products', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden: Admin access required' }, 403);
  const body = (await c.req.json()) as Record<string, any>;
  const id = `prod_${Date.now().toString(36)}`;
  const [created] = await db
    .insert(products)
    .values({
      id,
      slug: String(body.slug),
      name: String(body.name),
      categorySlug: String(body.categorySlug),
      basePrice: Math.round(Number(body.basePrice || 0)),
      tagline: String(body.tagline || ''),
      description: String(body.description || ''),
      customizable: Boolean(body.customizable),
      featured: Boolean(body.featured),
      tags: Array.isArray(body.tags) ? body.tags : [],
      sizes: Array.isArray(body.sizes) ? body.sizes : [],
      sizePrices: body.sizePrices ?? null,
      sizeStock: body.sizeStock ?? null,
    })
    .returning();

  const [variant] = await db
    .insert(productVariants)
    .values({
      id: `var_${id}_std`,
      productId: id,
      name: 'Standard',
      color: 'Default',
      colorHex: '#0E0E0F',
      price: created.basePrice,
      images: [],
      inStock: true,
      stockQuantity: 100,
      reorderThreshold: 5,
    })
    .returning();

  return c.json({ ok: true, product: { ...created, variants: [variant] } }, 201);
});

adminRouter.patch('/products/:id', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const id = c.req.param('id');
  const data = (await c.req.json()) as Record<string, any>;

  const existing = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!existing[0]) return c.json({ error: 'Product not found' }, 404);

  const priceChanged = data.basePrice !== undefined && Math.round(Number(data.basePrice)) !== existing[0].basePrice;
  const sizePricesChanged =
    data.sizePrices !== undefined &&
    !deepEqual(normalizeSizeMap(data.sizePrices), normalizeSizeMap(existing[0].sizePrices));
  const sizeStockChanged =
    data.sizeStock !== undefined &&
    !deepEqual(normalizeSizeMap(data.sizeStock), normalizeSizeMap(existing[0].sizeStock));

  if ((priceChanged || sizePricesChanged || sizeStockChanged) && !staff.isAdmin) {
    return c.json({ error: 'Forbidden: Only super admin can modify pricing or size stock' }, 403);
  }

  const [updated] = await db
    .update(products)
    .set({
      ...(data.name !== undefined ? { name: String(data.name) } : {}),
      ...(data.slug !== undefined ? { slug: String(data.slug) } : {}),
      ...(data.categorySlug !== undefined ? { categorySlug: String(data.categorySlug) } : {}),
      ...(data.basePrice !== undefined ? { basePrice: Math.round(Number(data.basePrice)) } : {}),
      ...(data.tagline !== undefined ? { tagline: String(data.tagline) } : {}),
      ...(data.description !== undefined ? { description: String(data.description) } : {}),
      ...(data.customizable !== undefined ? { customizable: Boolean(data.customizable) } : {}),
      ...(data.featured !== undefined ? { featured: Boolean(data.featured) } : {}),
      ...(data.tags !== undefined ? { tags: data.tags } : {}),
      ...(data.sizes !== undefined ? { sizes: data.sizes } : {}),
      ...(data.sizePrices !== undefined ? { sizePrices: data.sizePrices } : {}),
      ...(data.sizeStock !== undefined ? { sizeStock: data.sizeStock } : {}),
      updatedAt: new Date(),
    })
    .where(eq(products.id, id))
    .returning();

  return c.json({ ok: true, product: updated });
});

adminRouter.patch('/products/:id/price', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden: Admin access required' }, 403);
  const id = c.req.param('id');
  const { basePrice, syncVariants } = (await c.req.json()) as {
    basePrice: number;
    syncVariants?: boolean;
  };
  const sanitized = Math.max(0, Math.round(Number(basePrice)));
  const [updated] = await db
    .update(products)
    .set({ basePrice: sanitized, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  if (!updated) return c.json({ error: 'Product not found' }, 404);

  if (syncVariants) {
    await db
      .update(productVariants)
      .set({ price: sanitized })
      .where(eq(productVariants.productId, id));
  }

  if (updated.categorySlug === 'wall-studio' || id.startsWith('wall_')) {
    const cleanSlug = updated.slug.replace(/^wall-layout-/, '').replace(/^wall_/, '');
    const cleanId = id.replace(/^wall_/, '');
    await db
      .update(wallLayouts)
      .set({ basePrice: sanitized, updatedAt: new Date() })
      .where(or(eq(wallLayouts.slug, cleanSlug), eq(wallLayouts.id, cleanId), eq(wallLayouts.id, id)));
  }

  return c.json({ success: true, basePrice: sanitized, product: updated });
});

adminRouter.patch('/products/:id/name', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const id = c.req.param('id');
  const { name } = (await c.req.json()) as { name: string };
  if (!name?.trim()) return c.json({ error: 'Product name cannot be empty' }, 400);
  const [updated] = await db
    .update(products)
    .set({ name: name.trim(), updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  if (!updated) return c.json({ error: 'Product not found' }, 404);
  return c.json({ success: true, name: updated.name, product: updated });
});

adminRouter.patch('/products/:id/size-pricing', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const id = c.req.param('id');
  const { sizePrices, sizeStock } = (await c.req.json()) as {
    sizePrices: Record<string, number> | null;
    sizeStock: Record<string, unknown> | null;
  };
  const [updated] = await db
    .update(products)
    .set({ sizePrices, sizeStock, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  return c.json({ success: true, product: updated });
});

adminRouter.post('/products/batch-price', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const { categorySlug, newBasePrice, syncVariants = true } = (await c.req.json()) as {
    categorySlug: string | string[];
    newBasePrice: number;
    syncVariants?: boolean;
  };
  const sanitized = Math.max(0, Math.round(Number(newBasePrice)));
  const requested = (Array.isArray(categorySlug) ? categorySlug : [categorySlug])
    .map((s) => s.trim())
    .filter(Boolean);
  const targetCategories = Array.from(
    new Set(requested.flatMap((s) => (s === 'tees' ? ['tees', 'oversized-tees'] : [s]))),
  );

  const matched = await db
    .select({ id: products.id })
    .from(products)
    .where(inArray(products.categorySlug, targetCategories));
  if (matched.length === 0) {
    return c.json({ error: `No products found in category "${targetCategories.join(' / ')}"` }, 400);
  }

  await db
    .update(products)
    .set({ basePrice: sanitized, updatedAt: new Date() })
    .where(inArray(products.categorySlug, targetCategories));

  if (syncVariants) {
    await db
      .update(productVariants)
      .set({ price: sanitized })
      .where(inArray(productVariants.productId, matched.map((m) => m.id)));
  }

  return c.json({ success: true, count: matched.length, newPrice: sanitized });
});

adminRouter.delete('/products/:id', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const id = c.req.param('id');
  await db.delete(products).where(eq(products.id, id));
  return c.json({ ok: true });
});

adminRouter.post('/products/:id/variants', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const productId = c.req.param('id');
  const body = (await c.req.json()) as Record<string, any>;
  const [variant] = await db
    .insert(productVariants)
    .values({
      id: `var_${productId}_${Date.now().toString(36)}`,
      productId,
      name: String(body.name || 'Variant'),
      color: String(body.color || 'Default'),
      colorHex: String(body.colorHex || '#0E0E0F'),
      price: Math.round(Number(body.price || 0)),
      images: Array.isArray(body.images) ? body.images : [],
      inStock: body.inStock !== false,
      stockQuantity: Number(body.stockQuantity ?? 100),
      reorderThreshold: Number(body.reorderThreshold ?? 5),
    })
    .returning();
  return c.json({ ok: true, variant }, 201);
});

adminRouter.patch('/variants/:variantId', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const variantId = c.req.param('variantId');
  const body = (await c.req.json()) as Record<string, any>;
  if (body.price !== undefined && !staff.isAdmin) {
    return c.json({ error: 'Forbidden: Only super admin can edit variant price' }, 403);
  }
  const [variant] = await db
    .update(productVariants)
    .set({
      ...(body.name !== undefined ? { name: String(body.name) } : {}),
      ...(body.color !== undefined ? { color: String(body.color) } : {}),
      ...(body.colorHex !== undefined ? { colorHex: String(body.colorHex) } : {}),
      ...(body.price !== undefined ? { price: Math.round(Number(body.price)) } : {}),
      ...(body.images !== undefined ? { images: body.images } : {}),
      ...(body.inStock !== undefined ? { inStock: Boolean(body.inStock) } : {}),
      ...(body.stockQuantity !== undefined ? { stockQuantity: Math.max(0, Math.floor(Number(body.stockQuantity))) } : {}),
      ...(body.reorderThreshold !== undefined ? { reorderThreshold: Number(body.reorderThreshold) } : {}),
    })
    .where(eq(productVariants.id, variantId))
    .returning();
  return c.json({ ok: true, variant });
});

adminRouter.patch('/variants/:variantId/stock', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const variantId = c.req.param('variantId');
  const body = (await c.req.json()) as { inStock?: boolean; stockQuantity?: number };
  const patch: Record<string, unknown> = {};
  if (typeof body.stockQuantity === 'number') {
    const qty = Math.max(0, Math.floor(body.stockQuantity));
    patch.stockQuantity = qty;
    patch.inStock = qty > 0;
  } else if (typeof body.inStock === 'boolean') {
    patch.inStock = body.inStock;
  }
  const [variant] = await db
    .update(productVariants)
    .set(patch)
    .where(eq(productVariants.id, variantId))
    .returning();
  return c.json({ success: true, variant });
});

adminRouter.delete('/variants/:variantId', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  await db.delete(productVariants).where(eq(productVariants.id, c.req.param('variantId')));
  return c.json({ ok: true });
});

// ── Categories ────────────────────────────────────────────────────────────────

adminRouter.get('/categories', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const [cats, prods] = await Promise.all([db.select().from(categories), db.select({ categorySlug: products.categorySlug }).from(products)]);
  const counts = new Map<string, number>();
  for (const p of prods) counts.set(p.categorySlug, (counts.get(p.categorySlug) || 0) + 1);
  return c.json({
    categories: cats.map((cat) => ({
      ...cat,
      productCount: counts.get(cat.slug) ?? cat.productCount,
    })),
  });
});

adminRouter.post('/categories', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const body = (await c.req.json()) as { slug: string; name: string; description: string; tagline: string; gradient: string };
  const [created] = await db
    .insert(categories)
    .values({ id: `cat_${Date.now().toString(36)}`, ...body })
    .returning();
  return c.json({ ok: true, category: created }, 201);
});

adminRouter.patch('/categories/:id', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const body = (await c.req.json()) as { name?: string; description?: string; tagline?: string; gradient?: string };
  const [updated] = await db
    .update(categories)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(categories.id, c.req.param('id')))
    .returning();
  return c.json({ ok: true, category: updated });
});

adminRouter.delete('/categories/:id', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const id = c.req.param('id');
  const found = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  if (!found[0]) return c.json({ error: 'Category not found' }, 404);
  const assigned = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.categorySlug, found[0].slug));
  if ((assigned[0]?.count ?? 0) > 0) {
    return c.json({ error: `Cannot delete: ${assigned[0].count} product(s) still assigned` }, 400);
  }
  await db.delete(categories).where(eq(categories.id, id));
  return c.json({ ok: true });
});

// ── Customers ─────────────────────────────────────────────────────────────────

adminRouter.get('/customers', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);

  const [customerRows, allOrders, allItems] = await Promise.all([
    db.select().from(users).orderBy(desc(users.createdAt)),
    db.select().from(orders).orderBy(desc(orders.createdAt)),
    db.select().from(orderItems),
  ]);

  const itemsByOrder = new Map<number, Array<{ name: string; quantity: number }>>();
  for (const it of allItems) {
    const list = itemsByOrder.get(it.orderId) || [];
    list.push({ name: it.productName || 'Item', quantity: it.quantity || 1 });
    itemsByOrder.set(it.orderId, list);
  }

  const customers = customerRows.map((u) => {
    const uEmail = u.email.trim().toLowerCase();
    const uOrders = allOrders.filter(
      (o) => o.userId === u.id || (uEmail && o.customerEmail.trim().toLowerCase() === uEmail),
    );
    const totalSpent = uOrders
      .filter((o) => ['paid', 'completed'].includes(o.paymentStatus))
      .reduce((s, o) => s + (o.total || 0), 0);
    const itemQtyMap = new Map<string, number>();
    for (const ord of uOrders) {
      for (const it of itemsByOrder.get(ord.id) || []) {
        itemQtyMap.set(it.name, (itemQtyMap.get(it.name) || 0) + it.quantity);
      }
    }
    const orderedItems = Array.from(itemQtyMap.entries()).map(([name, quantity]) => ({
      name,
      quantity,
    }));
    const displayName = u.fullName || u.email.split('@')[0] || '—';
    return {
      id: String(u.id),
      name: displayName,
      fullName: displayName,
      email: u.email,
      phone: u.phone || '',
      role: u.role || 'CUSTOMER',
      authProvider: u.authProvider || 'email',
      orderCount: uOrders.length,
      ordersCount: uOrders.length,
      totalSpent,
      orderedItems,
      lastOrderAt: uOrders[0]?.createdAt ? uOrders[0].createdAt.toISOString() : null,
      visitCount: u.visitCount || 0,
      loginCount: u.loginCount || 0,
      lastVisitedAt: u.lastVisitedAt ? u.lastVisitedAt.toISOString() : null,
      lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      createdAt: u.createdAt.toISOString(),
    };
  });
  return c.json({ customers });
});

adminRouter.get('/customers/:id', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const id = Number(c.req.param('id'));
  const found = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!found[0]) return c.json({ error: 'Customer not found' }, 404);
  const u = found[0];
  const uOrders = await db
    .select()
    .from(orders)
    .where(or(eq(orders.userId, id), eq(orders.customerEmail, u.email)))
    .orderBy(desc(orders.createdAt));
  const orderIds = uOrders.map((o) => o.id);
  const itemsRows =
    orderIds.length > 0
      ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
      : [];
  const itemsByOrder = new Map<number, typeof itemsRows>();
  for (const it of itemsRows) {
    const list = itemsByOrder.get(it.orderId) || [];
    list.push(it);
    itemsByOrder.set(it.orderId, list);
  }
  const totalSpent = uOrders
    .filter((o) => ['paid', 'completed'].includes(o.paymentStatus))
    .reduce((s, o) => s + (o.total || 0), 0);

  return c.json({
    customer: {
      id: String(u.id),
      fullName: u.fullName || u.email.split('@')[0] || '—',
      email: u.email,
      phone: u.phone || '',
      role: u.role || 'CUSTOMER',
      authProvider: u.authProvider || 'email',
      notes: u.notes || '',
      visitCount: u.visitCount || 0,
      loginCount: u.loginCount || 0,
      lastVisitedAt: u.lastVisitedAt ? u.lastVisitedAt.toISOString() : null,
      lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      totalSpent,
      createdAt: u.createdAt.toISOString(),
      orders: uOrders.map((o) => ({
        id: String(o.id),
        publicOrderId: o.publicOrderId,
        status: o.orderStatus,
        paymentStatus: o.paymentStatus,
        total: o.total,
        createdAt: o.createdAt.toISOString(),
        items: (itemsByOrder.get(o.id) || []).map((it) => ({
          id: String(it.id),
          productId: it.productId,
          name: it.productName,
          variantName: it.variantName,
          size: it.size,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          totalPrice: it.totalPrice,
          imageUrl: it.imageUrl,
        })),
      })),
    },
  });
});

adminRouter.patch('/customers/:id/notes', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const id = Number(c.req.param('id'));
  const { notes } = (await c.req.json()) as { notes: string };
  await db.update(users).set({ notes }).where(eq(users.id, id));
  return c.json({ ok: true });
});

// ── Bulk Orders ───────────────────────────────────────────────────────────────

adminRouter.get('/bulk-orders', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);

  const [reqs, quotes] = await Promise.all([
    db.select().from(bulkOrderRequests).orderBy(desc(bulkOrderRequests.createdAt)),
    db.select().from(bulkOrderQuotes).orderBy(desc(bulkOrderQuotes.version)),
  ]);

  const mapped = reqs.map((r) => {
    const items = Array.isArray(r.items) ? r.items : [];
    const totalQuantity = items.reduce((s, it) => s + Number(it.totalQuantity || it.quantity || 0), 0);
    const apparelTypesSummary =
      Array.from(new Set(items.map((it) => String(it.apparelType || 'Custom Apparel')))).join(', ') ||
      'Custom Apparel';
    const latestQuote = quotes.find((q) => q.requestId === r.id);
    return {
      id: String(r.id),
      requestNumber: r.requestCode,
      customerName: r.contactName,
      companyName: r.organization || null,
      email: r.contactEmail,
      phone: r.contactPhone,
      orderType: r.eventType || 'Corporate / Team',
      eventName: null,
      totalQuantity,
      apparelTypesSummary,
      requiredDeliveryDate: r.createdAt.toISOString(),
      isUrgent: false,
      status: r.status || 'new',
      createdAt: r.createdAt.toISOString(),
      latestQuoteTotal: latestQuote ? latestQuote.total : null,
      latestQuoteVersion: latestQuote ? latestQuote.version : null,
      itemsCount: items.length,
      artworksCount: 0,
    };
  });

  return c.json({ orders: mapped });
});

adminRouter.get('/bulk-orders/:id', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const rawId = c.req.param('id');
  const numId = Number(rawId);
  const found = await db
    .select()
    .from(bulkOrderRequests)
    .where(Number.isFinite(numId) ? or(eq(bulkOrderRequests.id, numId), eq(bulkOrderRequests.requestCode, rawId)) : eq(bulkOrderRequests.requestCode, rawId))
    .limit(1);
  if (!found[0]) return c.json({ error: 'Bulk order not found' }, 404);
  const r = found[0];

  const [quotes, messages, history, artworks, emails] = await Promise.all([
    db.select().from(bulkOrderQuotes).where(eq(bulkOrderQuotes.requestId, r.id)).orderBy(desc(bulkOrderQuotes.version)),
    db.select().from(bulkOrderMessages).where(eq(bulkOrderMessages.requestId, r.id)).orderBy(bulkOrderMessages.createdAt),
    db.select().from(bulkOrderStatusHistory).where(eq(bulkOrderStatusHistory.requestId, r.id)).orderBy(desc(bulkOrderStatusHistory.createdAt)),
    db.select().from(bulkOrderArtworks).where(eq(bulkOrderArtworks.requestId, r.id)),
    db.select().from(emailEvents).where(eq(emailEvents.requestId, r.id)).orderBy(desc(emailEvents.createdAt)),
  ]);

  const items = Array.isArray(r.items) ? r.items : [];
  const totalQuantity = r.totalQuantity || items.reduce((s, it) => s + Number(it.totalQuantity || it.quantity || 0), 0);

  return c.json({
    request: {
      id: String(r.id),
      requestNumber: r.requestCode,
      orderType: r.orderType || r.eventType,
      companyName: r.companyName || r.organization,
      eventName: r.eventName || '',
      contactName: r.contactName,
      phone: r.contactPhone,
      email: r.contactEmail,
      totalQuantity,
      estimatedTotal: r.estimatedTotal,
      status: r.status,
      adminNotes: r.adminNotes || '',
      customerNotes: r.notes || '',
      createdAt: r.createdAt.toISOString(),
      items,
      artworks,
      quotes,
      messages,
      statusHistory: history,
      emailEvents: emails,
    },
  });
});

adminRouter.patch('/bulk-orders/:id', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const id = Number(c.req.param('id'));
  const body = (await c.req.json()) as { status?: string; adminNotes?: string; note?: string };
  const existing = await db.select().from(bulkOrderRequests).where(eq(bulkOrderRequests.id, id)).limit(1);
  if (!existing[0]) return c.json({ error: 'Not found' }, 404);

  await db
    .update(bulkOrderRequests)
    .set({
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.adminNotes !== undefined ? { adminNotes: body.adminNotes } : {}),
      updatedAt: new Date(),
    })
    .where(eq(bulkOrderRequests.id, id));

  if (body.status && body.status !== existing[0].status) {
    await db.insert(bulkOrderStatusHistory).values({
      requestId: id,
      oldStatus: existing[0].status,
      newStatus: body.status,
      changedBy: staff.email,
      note: body.note || `Updated to ${body.status}`,
    });
  }
  return c.json({ ok: true });
});

adminRouter.post('/bulk-orders/:id/quote', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const id = Number(c.req.param('id'));
  const body = (await c.req.json()) as Record<string, any>;

  const existingQuotes = await db
    .select()
    .from(bulkOrderQuotes)
    .where(eq(bulkOrderQuotes.requestId, id))
    .orderBy(desc(bulkOrderQuotes.version));
  const version = (existingQuotes[0]?.version || 0) + 1;

  const garmentPrice = Math.round(Number(body.garmentPrice || 0));
  const printingPrice = Math.round(Number(body.printingPrice || 0));
  const setupFee = Math.round(Number(body.setupFee || 0));
  const packagingFee = Math.round(Number(body.packagingFee || 0));
  const shippingFee = Math.round(Number(body.shippingFee || 0));
  const urgencyFee = Math.round(Number(body.urgencyFee || 0));
  const otherFees = Math.round(Number(body.otherFees || 0));
  const discount = Math.round(Number(body.discount || 0));
  const tax = Math.round(Number(body.tax || 0));
  const subtotal = garmentPrice + printingPrice + setupFee + packagingFee + shippingFee + urgencyFee + otherFees;
  const total = Math.max(0, subtotal - discount + tax);

  const [quote] = await db
    .insert(bulkOrderQuotes)
    .values({
      requestId: id,
      version,
      status: 'sent',
      garmentPrice,
      printingPrice,
      setupFee,
      packagingFee,
      shippingFee,
      urgencyFee,
      otherFees,
      subtotal,
      discount,
      tax,
      total,
      notes: String(body.notes || ''),
    })
    .returning();

  await db.update(bulkOrderRequests).set({ status: 'quote_sent', updatedAt: new Date() }).where(eq(bulkOrderRequests.id, id));
  return c.json({ ok: true, quote }, 201);
});

adminRouter.post('/bulk-orders/:id/messages', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const id = Number(c.req.param('id'));
  const { message } = (await c.req.json()) as { message: string };
  const [created] = await db
    .insert(bulkOrderMessages)
    .values({
      requestId: id,
      sender: 'admin',
      senderName: staff.fullName || staff.email,
      message,
    })
    .returning();
  return c.json({ ok: true, message: created }, 201);
});

adminRouter.post('/bulk-orders/:id/retry-email', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const rawId = c.req.param('id');
  const numId = Number(rawId);

  const reqs = await db
    .select()
    .from(bulkOrderRequests)
    .where(Number.isFinite(numId) ? or(eq(bulkOrderRequests.id, numId), eq(bulkOrderRequests.requestCode, rawId)) : eq(bulkOrderRequests.requestCode, rawId))
    .limit(1);
  if (!reqs[0]) return c.json({ success: false, message: 'Bulk request not found' }, 404);

  const arts = await db.select().from(bulkOrderArtworks).where(eq(bulkOrderArtworks.requestId, reqs[0].id));
  const res = await sendBulkOrderEmails({
    id: reqs[0].id,
    requestCode: reqs[0].requestCode,
    contactName: reqs[0].contactName,
    contactEmail: reqs[0].contactEmail,
    contactPhone: reqs[0].contactPhone,
    organization: reqs[0].organization,
    eventType: reqs[0].eventType,
    totalQuantity: reqs[0].totalQuantity,
    notes: reqs[0].notes,
    artworksCount: arts.length,
  });

  if (!res.adminSent && !res.customerSent && res.error) {
    return c.json({ success: false, message: res.error }, 400);
  }
  return c.json({ success: true, message: 'Email notification sent cleanly.' });
});

// ── Contact / Enquiries ───────────────────────────────────────────────────────

adminRouter.get('/contact', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const rows = await db.select().from(contactSubmissions).orderBy(desc(contactSubmissions.createdAt));
  return c.json({
    submissions: rows.map((r) => ({
      ...r,
      id: String(r.id),
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
  });
});

adminRouter.patch('/contact/:id', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const id = Number(c.req.param('id'));
  const { status } = (await c.req.json()) as { status: string };
  await db.update(contactSubmissions).set({ status, updatedAt: new Date() }).where(eq(contactSubmissions.id, id));
  return c.json({ ok: true });
});

adminRouter.delete('/contact/:id', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  await db.delete(contactSubmissions).where(eq(contactSubmissions.id, Number(c.req.param('id'))));
  return c.json({ ok: true });
});

adminRouter.post('/contact/:id/retry-email', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);
  const id = Number(c.req.param('id'));
  const subs = await db.select().from(contactSubmissions).where(eq(contactSubmissions.id, id)).limit(1);
  if (!subs[0]) return c.json({ success: false, message: 'Submission not found' }, 404);

  const latestEv = await db
    .select()
    .from(emailEvents)
    .where(eq(emailEvents.submissionId, id))
    .orderBy(desc(emailEvents.createdAt))
    .limit(1);

  const res = latestEv[0]
    ? await retryEmailEvent(latestEv[0].id)
    : await sendContactEmails(subs[0]).then((r) => ({ success: r.adminSent || r.customerSent, error: r.error }));

  await db
    .update(contactSubmissions)
    .set({
      emailStatus: res.success ? 'sent' : 'failed',
      emailError: res.error || null,
      updatedAt: new Date(),
    })
    .where(eq(contactSubmissions.id, id));

  if (!res.success) {
    return c.json({ success: false, message: res.error || 'Could not send email notification' }, 400);
  }
  return c.json({ success: true, message: 'Notification email resent.' });
});

// ── Coupons ───────────────────────────────────────────────────────────────────

adminRouter.get('/coupons', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  return c.json({
    coupons: rows.map((r) => ({
      ...r,
      id: String(r.id),
      expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    })),
  });
});

adminRouter.post('/coupons', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const b = (await c.req.json()) as Record<string, any>;
  const [created] = await db
    .insert(coupons)
    .values({
      code: String(b.code).toUpperCase().trim(),
      discountType: String(b.discountType || 'percentage'),
      discountValue: Math.round(Number(b.discountValue || 0)),
      isActive: b.isActive !== false,
      expiresAt: b.expiresAt ? new Date(b.expiresAt) : null,
      maxUses: b.maxUses ? Number(b.maxUses) : null,
      perCustomerLimit: b.perCustomerLimit ? Number(b.perCustomerLimit) : null,
      minOrderValue: b.minOrderValue ? Math.round(Number(b.minOrderValue)) : 0,
    })
    .returning();
  return c.json({ ok: true, coupon: { ...created, id: String(created.id) } }, 201);
});

adminRouter.patch('/coupons/:id', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const id = Number(c.req.param('id'));
  const b = (await c.req.json()) as Record<string, any>;
  const [updated] = await db
    .update(coupons)
    .set({
      ...(b.code !== undefined ? { code: String(b.code).toUpperCase().trim() } : {}),
      ...(b.discountType !== undefined ? { discountType: String(b.discountType) } : {}),
      ...(b.discountValue !== undefined ? { discountValue: Math.round(Number(b.discountValue)) } : {}),
      ...(b.isActive !== undefined ? { isActive: Boolean(b.isActive) } : {}),
      ...(b.expiresAt !== undefined ? { expiresAt: b.expiresAt ? new Date(b.expiresAt) : null } : {}),
      ...(b.maxUses !== undefined ? { maxUses: b.maxUses ? Number(b.maxUses) : null } : {}),
      ...(b.minOrderValue !== undefined ? { minOrderValue: Math.round(Number(b.minOrderValue || 0)) } : {}),
      updatedAt: new Date(),
    })
    .where(eq(coupons.id, id))
    .returning();
  return c.json({ ok: true, coupon: updated });
});

adminRouter.delete('/coupons/:id', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  await db.delete(coupons).where(eq(coupons.id, Number(c.req.param('id'))));
  return c.json({ ok: true });
});

// ── Limited Editions ──────────────────────────────────────────────────────────

adminRouter.get('/limited-edition', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);

  const [allProds, allVariants, allEditions, allStock] = await Promise.all([
    db.select().from(products).orderBy(products.name),
    db.select().from(productVariants),
    db.select().from(limitedEditions).orderBy(desc(limitedEditions.createdAt)),
    db.select().from(limitedEditionStock),
  ]);

  const prodWithVariants = allProds
    .map((p) => ({
      ...p,
      variants: allVariants.filter((v) => v.productId === p.id),
    }))
    .filter((p) => p.variants.length > 0);

  const editions = allEditions.map((ed) => ({
    ...ed,
    startsAt: ed.startsAt ? ed.startsAt.toISOString() : null,
    endsAt: ed.endsAt ? ed.endsAt.toISOString() : null,
    productName: allProds.find((p) => p.id === ed.productId)?.name || ed.productId,
    stock: allStock.filter((s) => s.editionId === ed.id),
  }));

  return c.json({ products: prodWithVariants, editions });
});

adminRouter.post('/limited-edition', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const b = (await c.req.json()) as {
    productId: string;
    title?: string;
    tagline?: string;
    description?: string;
    coverImage?: string;
    designId?: string;
    startsAt?: string | null;
    endsAt?: string | null;
    enabled?: boolean;
    stockRows: Array<{ variantId: string; size: string; capacity: number; price: number }>;
  };

  const prodRows = await db.select().from(products).where(eq(products.id, b.productId)).limit(1);
  if (!prodRows[0]) return c.json({ error: 'Product not found' }, 404);
  const prod = prodRows[0];

  const existing = await db
    .select()
    .from(limitedEditions)
    .where(eq(limitedEditions.productId, prod.id))
    .limit(1);

  const editionId = existing[0]?.id || `le_${Date.now().toString(36)}`;
  const payload = {
    slug: prod.slug,
    productId: prod.id,
    enabled: Boolean(b.enabled),
    startsAt: b.startsAt ? new Date(b.startsAt) : null,
    endsAt: b.endsAt ? new Date(b.endsAt) : null,
    title: (b.title || prod.name).trim(),
    tagline: (b.tagline || prod.tagline).trim(),
    description: (b.description || prod.description).trim(),
    coverImage: b.coverImage || null,
    designId: b.designId || null,
    updatedAt: new Date(),
  };

  if (existing[0]) {
    await db.update(limitedEditions).set(payload).where(eq(limitedEditions.id, editionId));
  } else {
    await db.insert(limitedEditions).values({ id: editionId, ...payload });
  }

  await db.delete(limitedEditionStock).where(eq(limitedEditionStock.editionId, editionId));
  if (Array.isArray(b.stockRows) && b.stockRows.length > 0) {
    await db.insert(limitedEditionStock).values(
      b.stockRows.map((row) => ({
        id: `le_stk_${editionId}_${row.variantId}_${row.size || 'default'}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
        editionId,
        variantId: row.variantId,
        size: row.size || '',
        listed: true,
        capacity: Math.max(0, Math.floor(Number(row.capacity || 0))),
        available: Math.max(0, Math.floor(Number(row.capacity || 0))),
        price: Math.max(1, Math.round(Number(row.price || prod.basePrice || 1))),
      })),
    );
  }

  return c.json({ ok: true, editionId });
});

adminRouter.patch('/limited-edition/:id/toggle', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const { enabled } = (await c.req.json()) as { enabled: boolean };
  await db
    .update(limitedEditions)
    .set({ enabled: Boolean(enabled), updatedAt: new Date() })
    .where(eq(limitedEditions.id, c.req.param('id')));
  return c.json({ ok: true });
});

adminRouter.delete('/limited-edition/:id', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  await db.delete(limitedEditions).where(eq(limitedEditions.id, c.req.param('id')));
  return c.json({ ok: true });
});

// ── Magazines & Templates ─────────────────────────────────────────────────────

adminRouter.get('/magazines', async (c) => {
  const staff = await getStaff(c);
  if (!staff) return c.json({ error: 'Unauthorized' }, 401);

  const [savedTpls, savedOrders] = await Promise.all([
    db.select().from(magazineTemplates).orderBy(desc(magazineTemplates.createdAt)),
    db.select().from(savedMagazines).orderBy(desc(savedMagazines.updatedAt)),
  ]);

  const dbRows = savedTpls.map((t) => ({
    id: t.id,
    name: t.name,
    category: t.category,
    pageCount: Array.isArray(t.pages) ? t.pages.length : 0,
    price: t.price,
    coverImage: t.coverImage,
    source: 'database' as const,
  }));

  const catalogue = MAGAZINE_TEMPLATE_CATALOG.map((t) => ({
    id: t.id,
    name: t.name,
    category: t.category,
    pageCount: t.pageCount,
    price: t.price ?? 499,
    coverImage: t.coverImage,
    source: 'catalogue' as const,
  }));

  const known = new Set(dbRows.map((d) => d.id));
  const templates = [...dbRows, ...catalogue.filter((t) => !known.has(t.id))];

  return c.json({
    templates,
    savedCount: dbRows.length,
    catalogueCount: catalogue.length,
    projects: savedOrders,
  });
});

adminRouter.post('/magazine-templates', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const body = (await c.req.json()) as Record<string, any>;
  if (!body.name || !Array.isArray(body.pages) || body.pages.length === 0) {
    return c.json({ success: false, error: 'Name and at least 1 page are required' }, 400);
  }
  const slug = String(body.name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const id = `tpl_custom_${Date.now().toString(36)}`;
  const [created] = await db
    .insert(magazineTemplates)
    .values({
      id,
      slug: `${slug}-${Date.now().toString(36)}`,
      name: String(body.name),
      category: String(body.category || 'fashion'),
      description: String(body.description || ''),
      coverImage: typeof body.coverImage === 'string' ? body.coverImage : null,
      badge: String(body.badge || 'NEW'),
      price: Math.round(Number(body.price || 499)),
      pages: body.pages,
    })
    .returning();

  return c.json({ success: true, template: created }, 201);
});

adminRouter.post('/magazine-templates/upload', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const body = await c.req.parseBody();
  const file = body['file'];
  if (!(file instanceof File)) {
    return c.json({ error: 'No file provided' }, 400);
  }
  const buf = await file.arrayBuffer();
  const b64 = Buffer.from(buf).toString('base64');
  const dataUrl = `data:${file.type || 'image/png'};base64,${b64}`;
  const assetId = `mag_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(uploadedAssets).values({
    assetId,
    sessionId: 'admin-magazine-builder',
    fileName: file.name,
    mimeType: file.type || 'image/png',
    dataUrl,
  });
  return c.json({ url: `/api/assets/${assetId}` });
});

// ── Staff ─────────────────────────────────────────────────────────────────────

adminRouter.get('/staff', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const staffRows = await db
    .select()
    .from(users)
    .where(inArray(users.role, ['ADMIN', 'STAFF']))
    .orderBy(desc(users.createdAt));

  return c.json({
    staff: staffRows.map((u) => ({
      id: String(u.id),
      fullName: u.fullName || '—',
      email: u.email,
      role: isSuperAdminEmail(u.email) ? 'ADMIN' : u.role,
      createdAt: u.createdAt.toISOString(),
    })),
  });
});

adminRouter.post('/staff/promote', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const { email } = (await c.req.json()) as { email: string };
  const clean = email.trim().toLowerCase();
  const found = await db.select().from(users).where(eq(users.email, clean)).limit(1);
  if (!found[0]) return c.json({ error: 'User with this email not found' }, 404);
  await db.update(users).set({ role: 'STAFF' }).where(eq(users.id, found[0].id));
  return c.json({ ok: true });
});

adminRouter.patch('/staff/:id/role', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const id = Number(c.req.param('id'));
  const { role } = (await c.req.json()) as { role: 'CUSTOMER' | 'STAFF' | 'ADMIN' };
  await db.update(users).set({ role }).where(eq(users.id, id));
  return c.json({ ok: true });
});

// ── Settings & Shipping Zones ─────────────────────────────────────────────────

adminRouter.get('/settings', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const [settingsRows, zoneRows] = await Promise.all([
    db.select().from(storeSettings).where(eq(storeSettings.id, 'singleton')).limit(1),
    db.select().from(shippingZones).orderBy(shippingZones.name),
  ]);
  return c.json({
    settings: settingsRows[0] || {
      id: 'singleton',
      storeName: 'Fregoro Studios',
      contactEmail: 'hello@fregorostudios.com',
      taxRate: 0,
      newOrderEmail: true,
    },
    shippingZones: zoneRows.map((z) => ({ ...z, id: String(z.id) })),
  });
});

adminRouter.put('/settings', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const b = (await c.req.json()) as {
    id?: string;
    storeName: string;
    contactEmail: string;
    taxRate: number;
    newOrderEmail?: boolean;
  };
  const targetId = b.id?.trim() || 'singleton';
  await db
    .insert(storeSettings)
    .values({
      id: targetId,
      storeName: b.storeName,
      contactEmail: b.contactEmail,
      taxRate: Math.round(Number(b.taxRate || 0)),
      newOrderEmail: b.newOrderEmail ?? true,
    })
    .onConflictDoUpdate({
      target: storeSettings.id,
      set: {
        storeName: b.storeName,
        contactEmail: b.contactEmail,
        taxRate: Math.round(Number(b.taxRate || 0)),
        updatedAt: new Date(),
      },
    });
  return c.json({ ok: true });
});

adminRouter.post('/shipping-zones', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  const b = (await c.req.json()) as { name: string; states: string[]; rateType: string; rateValue: number };
  const [zone] = await db
    .insert(shippingZones)
    .values({
      name: b.name,
      states: b.states || [],
      rateType: b.rateType || 'flat',
      rateValue: Math.round(Number(b.rateValue || 0)),
    })
    .returning();
  return c.json({ ok: true, zone: { ...zone, id: String(zone.id) } }, 201);
});

adminRouter.delete('/shipping-zones/:id', async (c) => {
  const admin = await getAdmin(c);
  if (!admin) return c.json({ error: 'Forbidden' }, 403);
  await db.delete(shippingZones).where(eq(shippingZones.id, Number(c.req.param('id'))));
  return c.json({ ok: true });
});
