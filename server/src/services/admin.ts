import { getPostgresSql } from '../db';
import { getR2StorageUsage, isR2Configured } from './r2';
import type { AuthActor } from '../middleware/auth';
import { formatPaymentProvider } from './business-details';
import { ensurePgAuthSchema } from './auth-store';

export interface AdminApiResult {
  status: number;
  body: unknown;
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string' && value) return new Date(value).toISOString();
  return new Date().toISOString();
}

function parseJsonRecord(raw: unknown): Record<string, string> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as Record<string, string>;
    } catch {
      return {};
    }
  }
  if (typeof raw === 'object') return raw as Record<string, string>;
  return {};
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

/**
 * Executes `/api/admin/*` and `/api/wall-studio/layouts` operations against
 * Supabase Postgres (`DATABASE_URL`). Returns `null` when `DATABASE_URL` is
 * unconfigured or the path falls through to local/secondary handlers.
 */
export async function handlePostgresAdminApi(params: {
  path: string;
  method: string;
  actor: AuthActor | null;
  readJson: () => Promise<Record<string, unknown> | null>;
}): Promise<AdminApiResult | null> {
  const sql = getPostgresSql();
  if (!sql) return null;

  const { path, method, actor, readJson } = params;
  const isWallLayoutWrite = path === 'wall-studio/layouts' && method === 'POST';
  const isWallLayoutRead = path === 'wall-studio/layouts' && method === 'GET';
  if (!path.startsWith('admin/') && !isWallLayoutWrite && !isWallLayoutRead) {
    return null;
  }

  if (!isWallLayoutRead) {
    if (!actor || !actor.isStaff) {
      return { status: 401, body: { ok: false, error: 'Unauthorized: Staff or Admin access required' } };
    }
  }

  if (path === 'admin/dashboard' && method === 'GET') {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    const [allOrders, custCountRows, allOrderItems, lowStockRows] = await Promise.all([
      sql`
        SELECT o.*, u."fullName" as user_full_name, u.email as user_email, u.phone as user_phone
        FROM public."Order" o
        LEFT JOIN public."User" u ON u.id = o."userId"
        ORDER BY o."createdAt" DESC
      `,
      sql`SELECT count(*)::int as cnt FROM public."User" WHERE role = 'CUSTOMER'`,
      sql`SELECT oi."orderId", oi."productId", oi."productNameSnapshot", oi.quantity FROM public."OrderItem" oi`,
      sql`
        SELECT pv.id, pv.name, pv.color, pv."stockQuantity", pv."inStock",
               p.id as product_id, p.name as product_name
        FROM public."ProductVariant" pv
        INNER JOIN public."Product" p ON p.id = pv."productId"
        WHERE pv."inStock" = false OR pv."stockQuantity" <= 5
        LIMIT 10
      `,
    ]);

    const paidStatuses = new Set(['paid', 'completed']);
    const paidOrders = allOrders.filter((o) => paidStatuses.has(String(o.paymentStatus || '').toLowerCase()));
    const totalOrders = allOrders.length;
    const totalRevenue = paidOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const ordersToday = allOrders.filter((o) => new Date(String(o.createdAt)) >= todayStart).length;
    const aov = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;
    const totalCustomers = Number(custCountRows[0]?.cnt ?? 0);

    const itemCountByOrder = new Map<string, number>();
    for (const it of allOrderItems) {
      const oid = String(it.orderId);
      itemCountByOrder.set(oid, (itemCountByOrder.get(oid) || 0) + Number(it.quantity || 1));
    }

    const recentOrders = allOrders.slice(0, 10).map((o) => {
      const addr = parseJsonRecord(o.shippingAddress);
      return {
        id: String(o.id),
        publicOrderId: o.publicOrderId || String(o.id),
        customerName: String(o.user_full_name || addr.name || 'Customer'),
        customerEmail: String(o.user_email || addr.email || '—'),
        customerPhone: String(o.user_phone || addr.phone || '—'),
        shippingAddress: addr,
        total: Number(o.total || 0),
        status: String(o.status || 'placed'),
        paymentStatus: String(o.paymentStatus || 'pending'),
        paymentProvider: formatPaymentProvider(o.paymentProvider as string | null),
        createdAt: toIso(o.createdAt),
        itemCount: itemCountByOrder.get(String(o.id)) || 0,
      };
    });

    const revenueData90d = paidOrders
      .filter((o) => new Date(String(o.createdAt)) >= ninetyDaysAgo)
      .map((o) => ({ total: Number(o.total || 0), date: toIso(o.createdAt) }));

    const paid30Ids = new Set(
      paidOrders
        .filter((o) => new Date(String(o.createdAt)) >= thirtyDaysAgo)
        .map((o) => String(o.id)),
    );
    const salesByProduct = new Map<string, { name: string; units: number }>();
    for (const item of allOrderItems) {
      if (!paid30Ids.has(String(item.orderId))) continue;
      const pid = String(item.productId || item.productNameSnapshot || 'item');
      const prev = salesByProduct.get(pid) || {
        name: String(item.productNameSnapshot || 'Product'),
        units: 0,
      };
      prev.units += Number(item.quantity || 1);
      salesByProduct.set(pid, prev);
    }
    const topProducts = Array.from(salesByProduct.entries())
      .sort((a, b) => b[1].units - a[1].units)
      .slice(0, 5)
      .map(([id, v]) => ({ id, name: v.name, unitsSold: v.units }));

    const lowStockVariants = lowStockRows.map((v) => ({
      id: String(v.id),
      name: String(v.name || ''),
      color: String(v.color || ''),
      stockQuantity: Number(v.stockQuantity ?? 0),
      inStock: Boolean(v.inStock),
      product: { id: String(v.product_id), name: String(v.product_name || '') },
    }));

    return {
      status: 200,
      body: {
        stats: { totalRevenue, ordersToday, totalCustomers, totalOrders, aov },
        recentOrders,
        revenueData90d,
        topProducts,
        lowStockVariants,
      },
    };
  }

  if (path === 'admin/analytics' && method === 'GET') {
    if (!actor?.isAdmin) return { status: 403, body: { error: 'Forbidden' } };

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const paid30 = await sql`
      SELECT id, total, "createdAt"
      FROM public."Order"
      WHERE "createdAt" >= ${thirtyDaysAgo.toISOString()}
        AND LOWER("paymentStatus") IN ('paid', 'completed')
    `;
    const totalRevenue30d = paid30.reduce((s, o) => s + Number(o.total || 0), 0);
    const totalOrders30d = paid30.length;
    const avgOrderValue = totalOrders30d > 0 ? totalRevenue30d / totalOrders30d : 0;

    const dailyMap = new Map<string, number>();
    for (let d = 29; d >= 0; d--) {
      const dt = new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
      dailyMap.set(dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), 0);
    }
    for (const o of paid30) {
      const dt = new Date(String(o.createdAt));
      const label = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      dailyMap.set(label, (dailyMap.get(label) || 0) + Number(o.total || 0));
    }
    const chartData = Array.from(dailyMap.entries()).map(([date, revenue]) => ({ date, revenue }));

    const paidIds = paid30.map((o) => String(o.id));
    const soldItems =
      paidIds.length > 0
        ? await sql`SELECT "productNameSnapshot", quantity FROM public."OrderItem" WHERE "orderId" = ANY(${paidIds})`
        : [];
    const sellerMap = new Map<string, number>();
    for (const it of soldItems) {
      const name = String(it.productNameSnapshot || 'Product');
      sellerMap.set(name, (sellerMap.get(name) || 0) + Number(it.quantity || 1));
    }
    const topSellers = Array.from(sellerMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, unitsSold]) => ({ name, unitsSold }));

    return {
      status: 200,
      body: { totalRevenue30d, totalOrders30d, avgOrderValue, chartData, topSellers },
    };
  }

  if (path === 'admin/storage/stats' && method === 'GET') {
    const R2_MAX_BYTES = 10 * 1024 * 1024 * 1024;
    const DB_MAX_BYTES = 500 * 1024 * 1024;
    const [[counts], r2Usage] = await Promise.all([
      sql`
        SELECT
          (SELECT count(*)::int FROM public."Order") as orders_cnt,
          (SELECT count(*)::int FROM public."Product") as products_cnt,
          (SELECT count(*)::int FROM public."User") as users_cnt,
          (SELECT count(*)::int FROM public."StoredFile") as files_cnt,
          (SELECT coalesce(sum("fileSize"), 0)::bigint FROM public."StoredFile") as files_bytes
      `,
      isR2Configured() ? getR2StorageUsage().catch(() => null) : Promise.resolve(null),
    ]);
    const dbBytes = Math.max(
      1024 * 1024,
      Number(counts?.orders_cnt || 0) * 4096 +
        Number(counts?.products_cnt || 0) * 8192 +
        Number(counts?.users_cnt || 0) * 2048,
    );
    const r2Bytes = r2Usage ? r2Usage.totalBytes : Number(counts?.files_bytes || 0);
    const r2Count = r2Usage ? r2Usage.fileCount : Number(counts?.files_cnt || 0);
    return {
      status: 200,
      body: {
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
      },
    };
  }

  if (path === 'admin/orders' && method === 'GET') {
    const [allOrders, allItems] = await Promise.all([
      sql`
        SELECT o.*, u."fullName" as user_full_name, u.email as user_email, u.phone as user_phone
        FROM public."Order" o
        LEFT JOIN public."User" u ON u.id = o."userId"
        ORDER BY o."createdAt" DESC
      `,
      sql`SELECT * FROM public."OrderItem"`,
    ]);
    const itemsByOrder = new Map<string, Array<Record<string, unknown>>>();
    for (const it of allItems) {
      const oid = String(it.orderId);
      const list = itemsByOrder.get(oid) || [];
      list.push(it);
      itemsByOrder.set(oid, list);
    }
    return {
      status: 200,
      body: {
        orders: allOrders.map((o) => {
          const items = itemsByOrder.get(String(o.id)) || [];
          const addr = parseJsonRecord(o.shippingAddress);
          return {
            id: String(o.id),
            publicOrderId: o.publicOrderId || String(o.id),
            customerName: String(o.user_full_name || addr.name || 'Customer'),
            customerEmail: String(o.user_email || addr.email || '—'),
            customerPhone: String(o.user_phone || addr.phone || '—'),
            shippingAddress: {
              name: String(o.user_full_name || addr.name || 'Customer'),
              street: addr.street || '',
              city: addr.city || '',
              state: addr.state || '',
              zip: addr.zip || '',
              country: addr.country || 'India',
              phone: String(o.user_phone || addr.phone || ''),
              email: String(o.user_email || addr.email || ''),
            },
            status: String(o.status || 'placed'),
            paymentStatus: String(o.paymentStatus || 'pending'),
            paymentProvider: formatPaymentProvider(o.paymentProvider as string | null),
            total: Number(o.total || 0),
            itemCount: items.reduce((sum, i) => sum + Number(i.quantity || 1), 0),
            createdAt: toIso(o.createdAt),
            couponCode: o.couponCode || null,
            discount: Number(o.discount || 0),
            shippingMethod: o.shippingMethod || 'standard',
            carrier: o.carrier || null,
            trackingNumber: o.trackingNumber || null,
            trackingUrl: o.trackingUrl || null,
            items: items.map((i) => {
              const custom = parseJsonRecord(i.customization);
              return {
                id: String(i.id),
                productName: String(i.productNameSnapshot || 'Product'),
                quantity: Number(i.quantity || 1),
                size: String(i.size || 'M'),
                price: Number(i.unitPrice ?? i.price ?? 0),
                totalPrice: Number(i.totalPrice ?? i.price ?? 0),
                artworkUrl: custom.designFileUrl || custom.frontDesignFileUrl || null,
              };
            }),
          };
        }),
      },
    };
  }

  const orderDetailMatch = path.match(/^admin\/orders\/([^/]+)$/);
  if (orderDetailMatch && method === 'GET') {
    const id = decodeURIComponent(orderDetailMatch[1]);
    const rows = await sql`
      SELECT o.*, u."fullName" as user_full_name, u.email as user_email, u.phone as user_phone
      FROM public."Order" o
      LEFT JOIN public."User" u ON u.id = o."userId"
      WHERE o.id = ${id} OR o."publicOrderId" = ${id}
      LIMIT 1
    `;
    const o = rows[0];
    if (!o) return { status: 404, body: { error: 'Order not found' } };
    const items = await sql`SELECT * FROM public."OrderItem" WHERE "orderId" = ${o.id}`;
    const addr = parseJsonRecord(o.shippingAddress);
    return {
      status: 200,
      body: {
        order: {
          id: String(o.id),
          publicOrderId: o.publicOrderId || String(o.id),
          customerName: String(o.user_full_name || addr.name || 'Customer'),
          customerEmail: String(o.user_email || addr.email || '—'),
          customerPhone: String(o.user_phone || addr.phone || '—'),
          shippingAddress: addr,
          subtotal: Number(o.subtotal || 0),
          shippingFee: Number(o.shippingFee || 0),
          discount: Number(o.discount || 0),
          tax: Number(o.tax || 0),
          total: Number(o.total || 0),
          couponCode: o.couponCode || null,
          status: String(o.status || 'placed'),
          paymentStatus: String(o.paymentStatus || 'pending'),
          paymentProvider: formatPaymentProvider(o.paymentProvider as string | null),
          paymentGatewayOrderId: o.paymentGatewayOrderId || null,
          paymentGatewayPaymentId: o.paymentGatewayPaymentId || null,
          shippingMethod: o.shippingMethod || 'standard',
          internalNotes: o.internalNotes || '',
          carrier: o.carrier || '',
          trackingNumber: o.trackingNumber || '',
          trackingUrl: o.trackingUrl || '',
          estimatedDeliveryDate: o.estimatedDeliveryDate ? toIso(o.estimatedDeliveryDate) : null,
          createdAt: toIso(o.createdAt),
          items: items.map((i) => ({
            id: String(i.id),
            productId: String(i.productId || ''),
            productName: String(i.productNameSnapshot || 'Product'),
            variantName: i.skuSnapshot || '',
            size: String(i.size || 'M'),
            quantity: Number(i.quantity || 1),
            unitPrice: Number(i.unitPrice ?? i.price ?? 0),
            totalPrice: Number(i.totalPrice ?? i.price ?? 0),
            customization: parseJsonRecord(i.customization),
          })),
        },
      },
    };
  }

  const orderStatusMatch = path.match(/^admin\/orders\/([^/]+)\/status$/);
  if (orderStatusMatch && method === 'PATCH') {
    const id = decodeURIComponent(orderStatusMatch[1]);
    const body = await readJson();
    const status = String(body?.status || '').trim();
    if (!status) return { status: 400, body: { error: 'Status is required' } };
    await sql`UPDATE public."Order" SET status = ${status}, "updatedAt" = NOW() WHERE id = ${id} OR "publicOrderId" = ${id}`;
    return { status: 200, body: { ok: true, status } };
  }

  const orderNotesMatch = path.match(/^admin\/orders\/([^/]+)\/notes$/);
  if (orderNotesMatch && method === 'PATCH') {
    const id = decodeURIComponent(orderNotesMatch[1]);
    const body = await readJson();
    await sql`UPDATE public."Order" SET "internalNotes" = ${String(body?.internalNotes ?? '')}, "updatedAt" = NOW() WHERE id = ${id} OR "publicOrderId" = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  const orderTrackingMatch = path.match(/^admin\/orders\/([^/]+)\/tracking$/);
  if (orderTrackingMatch && method === 'PATCH') {
    const id = decodeURIComponent(orderTrackingMatch[1]);
    const body = await readJson();
    await sql`
      UPDATE public."Order"
      SET carrier = ${String(body?.carrier || '')},
          "trackingNumber" = ${String(body?.trackingNumber || '')},
          "trackingUrl" = ${String(body?.trackingUrl || '')},
          "estimatedDeliveryDate" = ${body?.estimatedDeliveryDate ? String(body.estimatedDeliveryDate) : null},
          "updatedAt" = NOW()
      WHERE id = ${id} OR "publicOrderId" = ${id}
    `;
    return { status: 200, body: { ok: true } };
  }

  if (path === 'admin/products' && method === 'GET') {
    const [allProducts, allVariants, allCategories] = await Promise.all([
      sql`SELECT * FROM public."Product" ORDER BY "createdAt" DESC`,
      sql`SELECT * FROM public."ProductVariant"`,
      sql`SELECT * FROM public."Category" ORDER BY name ASC`,
    ]);
    const variantsByProduct = new Map<string, Array<Record<string, unknown>>>();
    for (const v of allVariants) {
      const pid = String(v.productId);
      const list = variantsByProduct.get(pid) || [];
      list.push(v);
      variantsByProduct.set(pid, list);
    }
    return {
      status: 200,
      body: {
        products: allProducts.map((p) => ({
          ...p,
          variants: variantsByProduct.get(String(p.id)) || [],
        })),
        categories: allCategories,
      },
    };
  }

  const productDetailMatch = path.match(/^admin\/products\/([^/]+)$/);
  if (productDetailMatch && method === 'GET') {
    const id = decodeURIComponent(productDetailMatch[1]);
    const [prodRows, varRows, catRows] = await Promise.all([
      sql`SELECT * FROM public."Product" WHERE id = ${id} OR slug = ${id} LIMIT 1`,
      sql`SELECT * FROM public."ProductVariant" WHERE "productId" = ${id}`,
      sql`SELECT * FROM public."Category" ORDER BY name ASC`,
    ]);
    if (!prodRows[0]) return { status: 404, body: { error: 'Product not found' } };
    return { status: 200, body: { product: { ...prodRows[0], variants: varRows }, categories: catRows } };
  }

  if (path === 'admin/products' && method === 'POST') {
    const b = await readJson();
    const id = String(b?.id || makeId('prod'));
    const slug = String(b?.slug || id).trim();
    const [created] = await sql`
      INSERT INTO public."Product" (
        id, slug, name, tagline, description, "categorySlug", "basePrice",
        customizable, tags, featured, sizes, "sizePrices", "sizeStock", "createdAt", "updatedAt"
      ) VALUES (
        ${id}, ${slug}, ${String(b?.name || 'Untitled Product').trim()},
        ${String(b?.tagline || '')}, ${String(b?.description || '')},
        ${String(b?.categorySlug || 'tees')}, ${Number(b?.basePrice || 0)},
        ${Boolean(b?.customizable)}, ${Array.isArray(b?.tags) ? b.tags : []},
        ${Boolean(b?.featured)}, ${Array.isArray(b?.sizes) ? b.sizes : ['S', 'M', 'L', 'XL']},
        ${JSON.stringify(b?.sizePrices || {})}::jsonb, ${JSON.stringify(b?.sizeStock || {})}::jsonb,
        NOW(), NOW()
      ) RETURNING *
    `;
    return { status: 201, body: { ok: true, product: { ...created, variants: [] } } };
  }

  if (productDetailMatch && method === 'PATCH') {
    const id = decodeURIComponent(productDetailMatch[1]);
    const b = await readJson();
    await sql`
      UPDATE public."Product"
      SET name = COALESCE(${b?.name !== undefined ? String(b.name) : null}, name),
          tagline = COALESCE(${b?.tagline !== undefined ? String(b.tagline) : null}, tagline),
          description = COALESCE(${b?.description !== undefined ? String(b.description) : null}, description),
          "categorySlug" = COALESCE(${b?.categorySlug !== undefined ? String(b.categorySlug) : null}, "categorySlug"),
          "basePrice" = COALESCE(${b?.basePrice !== undefined ? Number(b.basePrice) : null}, "basePrice"),
          featured = COALESCE(${b?.featured !== undefined ? Boolean(b.featured) : null}, featured),
          customizable = COALESCE(${b?.customizable !== undefined ? Boolean(b.customizable) : null}, customizable),
          "updatedAt" = NOW()
      WHERE id = ${id}
    `;
    return { status: 200, body: { ok: true } };
  }

  const productPriceMatch = path.match(/^admin\/products\/([^/]+)\/price$/);
  if (productPriceMatch && method === 'PATCH') {
    const id = decodeURIComponent(productPriceMatch[1]);
    const b = await readJson();
    await sql`UPDATE public."Product" SET "basePrice" = ${Number(b?.basePrice || 0)}, "updatedAt" = NOW() WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  const productNameMatch = path.match(/^admin\/products\/([^/]+)\/name$/);
  if (productNameMatch && method === 'PATCH') {
    const id = decodeURIComponent(productNameMatch[1]);
    const b = await readJson();
    await sql`UPDATE public."Product" SET name = ${String(b?.name || '').trim()}, "updatedAt" = NOW() WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  const productSizePricingMatch = path.match(/^admin\/products\/([^/]+)\/size-pricing$/);
  if (productSizePricingMatch && method === 'PATCH') {
    const id = decodeURIComponent(productSizePricingMatch[1]);
    const b = await readJson();
    await sql`
      UPDATE public."Product"
      SET "sizePrices" = ${JSON.stringify(b?.sizePrices || {})}::jsonb,
          "sizeStock" = ${JSON.stringify(b?.sizeStock || {})}::jsonb,
          "updatedAt" = NOW()
      WHERE id = ${id}
    `;
    return { status: 200, body: { ok: true } };
  }

  if (path === 'admin/products/batch-price' && method === 'POST') {
    const b = await readJson();
    const ids = Array.isArray(b?.productIds) ? b.productIds.map(String) : [];
    const basePrice = Number(b?.basePrice || 0);
    if (ids.length > 0) {
      await sql`UPDATE public."Product" SET "basePrice" = ${basePrice}, "updatedAt" = NOW() WHERE id = ANY(${ids})`;
    }
    return { status: 200, body: { ok: true, updated: ids.length } };
  }

  if (productDetailMatch && method === 'DELETE') {
    const id = decodeURIComponent(productDetailMatch[1]);
    await sql`DELETE FROM public."ProductVariant" WHERE "productId" = ${id}`;
    await sql`DELETE FROM public."Product" WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  const addVariantMatch = path.match(/^admin\/products\/([^/]+)\/variants$/);
  if (addVariantMatch && method === 'POST') {
    const productId = decodeURIComponent(addVariantMatch[1]);
    const b = await readJson();
    const id = makeId('var');
    const [created] = await sql`
      INSERT INTO public."ProductVariant" (
        id, "productId", name, color, "colorHex", price, images, "inStock", "stockQuantity", "reorderThreshold"
      ) VALUES (
        ${id}, ${productId}, ${String(b?.name || 'Variant')}, ${String(b?.color || 'Black')},
        ${String(b?.colorHex || '#000000')}, ${Number(b?.price || 0)},
        ${Array.isArray(b?.images) ? b.images : []}, ${b?.inStock !== false},
        ${Number(b?.stockQuantity ?? 10)}, ${Number(b?.reorderThreshold ?? 5)}
      ) RETURNING *
    `;
    return { status: 201, body: { ok: true, variant: created } };
  }

  const variantMatch = path.match(/^admin\/variants\/([^/]+)$/);
  if (variantMatch && method === 'PATCH') {
    const vid = decodeURIComponent(variantMatch[1]);
    const b = await readJson();
    await sql`
      UPDATE public."ProductVariant"
      SET name = COALESCE(${b?.name !== undefined ? String(b.name) : null}, name),
          color = COALESCE(${b?.color !== undefined ? String(b.color) : null}, color),
          "colorHex" = COALESCE(${b?.colorHex !== undefined ? String(b.colorHex) : null}, "colorHex"),
          price = COALESCE(${b?.price !== undefined ? Number(b.price) : null}, price),
          "inStock" = COALESCE(${b?.inStock !== undefined ? Boolean(b.inStock) : null}, "inStock"),
          "stockQuantity" = COALESCE(${b?.stockQuantity !== undefined ? Number(b.stockQuantity) : null}, "stockQuantity")
      WHERE id = ${vid}
    `;
    return { status: 200, body: { ok: true } };
  }

  const variantStockMatch = path.match(/^admin\/variants\/([^/]+)\/stock$/);
  if (variantStockMatch && method === 'PATCH') {
    const vid = decodeURIComponent(variantStockMatch[1]);
    const b = await readJson();
    const qty = Number(b?.stockQuantity ?? 0);
    await sql`UPDATE public."ProductVariant" SET "stockQuantity" = ${qty}, "inStock" = ${b?.inStock !== undefined ? Boolean(b.inStock) : qty > 0} WHERE id = ${vid}`;
    return { status: 200, body: { ok: true } };
  }

  if (variantMatch && method === 'DELETE') {
    const vid = decodeURIComponent(variantMatch[1]);
    await sql`DELETE FROM public."ProductVariant" WHERE id = ${vid}`;
    return { status: 200, body: { ok: true } };
  }

  if (path === 'admin/categories' && method === 'GET') {
    const categories = await sql`SELECT * FROM public."Category" ORDER BY name ASC`;
    return { status: 200, body: { categories } };
  }

  if (path === 'admin/categories' && method === 'POST') {
    const b = await readJson();
    const id = makeId('cat');
    const [created] = await sql`
      INSERT INTO public."Category" (id, slug, name, description, tagline, featured, gradient, image, "createdAt", "updatedAt")
      VALUES (
        ${id}, ${String(b?.slug || id)}, ${String(b?.name || 'Category')},
        ${String(b?.description || '')}, ${String(b?.tagline || '')},
        ${Boolean(b?.featured)}, ${String(b?.gradient || '')}, ${b?.image ? String(b.image) : null},
        NOW(), NOW()
      ) RETURNING *
    `;
    return { status: 201, body: { ok: true, category: created } };
  }

  const categoryMatch = path.match(/^admin\/categories\/([^/]+)$/);
  if (categoryMatch && method === 'PATCH') {
    const id = decodeURIComponent(categoryMatch[1]);
    const b = await readJson();
    await sql`
      UPDATE public."Category"
      SET name = COALESCE(${b?.name !== undefined ? String(b.name) : null}, name),
          slug = COALESCE(${b?.slug !== undefined ? String(b.slug) : null}, slug),
          description = COALESCE(${b?.description !== undefined ? String(b.description) : null}, description),
          tagline = COALESCE(${b?.tagline !== undefined ? String(b.tagline) : null}, tagline),
          featured = COALESCE(${b?.featured !== undefined ? Boolean(b.featured) : null}, featured),
          "updatedAt" = NOW()
      WHERE id = ${id}
    `;
    return { status: 200, body: { ok: true } };
  }

  if (categoryMatch && method === 'DELETE') {
    const id = decodeURIComponent(categoryMatch[1]);
    await sql`DELETE FROM public."Category" WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  if (path === 'admin/customers' && method === 'GET') {
    await ensurePgAuthSchema().catch(() => false);
    const [allUsers, allOrders, allItems] = await Promise.all([
      sql`
        SELECT id, email, "fullName", phone, role, notes,
               COALESCE("visitCount", 0)::int AS "visitCount",
               COALESCE("loginCount", 0)::int AS "loginCount",
               "lastVisitedAt", "lastLoginAt",
               COALESCE("authProvider", 'email') AS "authProvider",
               "createdAt"
        FROM public."User"
        ORDER BY "createdAt" DESC
      `,
      sql`
        SELECT id, "userId", "shippingAddress", total, "paymentStatus", status, "createdAt"
        FROM public."Order"
        ORDER BY "createdAt" DESC
      `,
      sql`
        SELECT "orderId", "productNameSnapshot", quantity
        FROM public."OrderItem"
      `,
    ]);

    const itemsByOrder = new Map<string, Array<{ name: string; quantity: number }>>();
    for (const it of allItems) {
      const oid = String(it.orderId);
      const list = itemsByOrder.get(oid) || [];
      list.push({
        name: String(it.productNameSnapshot || 'Item'),
        quantity: Number(it.quantity || 1),
      });
      itemsByOrder.set(oid, list);
    }

    return {
      status: 200,
      body: {
        customers: allUsers.map((u) => {
          const uid = String(u.id);
          const uEmail = String(u.email || '').trim().toLowerCase();
          const uOrders = allOrders.filter((o) => {
            if (String(o.userId || '') === uid) return true;
            if (!uEmail) return false;
            const addr = parseJsonRecord(o.shippingAddress);
            return String(addr.email || '').trim().toLowerCase() === uEmail;
          });
          const totalSpent = uOrders
            .filter((o) => ['paid', 'completed'].includes(String(o.paymentStatus || '').toLowerCase()))
            .reduce((s, o) => s + Number(o.total || 0), 0);

          const itemQtyMap = new Map<string, number>();
          for (const ord of uOrders) {
            for (const it of itemsByOrder.get(String(ord.id)) || []) {
              itemQtyMap.set(it.name, (itemQtyMap.get(it.name) || 0) + it.quantity);
            }
          }
          const orderedItems = Array.from(itemQtyMap.entries()).map(([name, quantity]) => ({
            name,
            quantity,
          }));

          const displayName =
            String(u.fullName || '').trim() || String(u.email || '').split('@')[0] || '—';
          const isGuest = uid.startsWith('guest_');
          return {
            id: uid,
            name: displayName,
            fullName: displayName,
            email: String(u.email || ''),
            phone: String(u.phone || ''),
            role: String(u.role || 'CUSTOMER'),
            authProvider: isGuest ? 'guest' : String(u.authProvider || 'email'),
            notes: String(u.notes || ''),
            orderCount: uOrders.length,
            ordersCount: uOrders.length,
            totalSpent,
            orderedItems,
            lastOrderAt: uOrders[0]?.createdAt ? toIso(uOrders[0].createdAt) : null,
            visitCount: Number(u.visitCount || 0),
            loginCount: Number(u.loginCount || 0),
            lastVisitedAt: u.lastVisitedAt ? toIso(u.lastVisitedAt) : null,
            lastLoginAt: u.lastLoginAt ? toIso(u.lastLoginAt) : null,
            createdAt: toIso(u.createdAt),
          };
        }),
      },
    };
  }

  const customerMatch = path.match(/^admin\/customers\/([^/]+)$/);
  if (customerMatch && method === 'GET') {
    await ensurePgAuthSchema().catch(() => false);
    const id = decodeURIComponent(customerMatch[1]);
    const userRows = await sql`
      SELECT id, email, "fullName", phone, role, notes,
             COALESCE("visitCount", 0)::int AS "visitCount",
             COALESCE("loginCount", 0)::int AS "loginCount",
             "lastVisitedAt", "lastLoginAt",
             COALESCE("authProvider", 'email') AS "authProvider",
             "createdAt"
      FROM public."User"
      WHERE id = ${id}
      LIMIT 1
    `;
    if (!userRows[0]) return { status: 404, body: { error: 'Customer not found' } };
    const u = userRows[0];
    const uEmail = String(u.email || '').trim().toLowerCase();
    const recentOrders = await sql`
      SELECT id, "publicOrderId", "userId", "shippingAddress",
             subtotal, discount, "shippingFee", total, status, "paymentStatus", "paymentProvider", "createdAt"
      FROM public."Order"
      ORDER BY "createdAt" DESC
      LIMIT 1000
    `;
    const userOrders = recentOrders.filter((o) => {
      if (String(o.userId || '') === id) return true;
      if (!uEmail) return false;
      const addr = parseJsonRecord(o.shippingAddress);
      return String(addr.email || '').trim().toLowerCase() === uEmail;
    });
    const orderIds = userOrders.map((o) => String(o.id));
    const orderItemsRows =
      orderIds.length > 0
        ? await sql`
            SELECT id, "orderId", "productId", "productNameSnapshot", size, quantity, "unitPrice", "totalPrice", price
            FROM public."OrderItem"
            WHERE "orderId" = ANY(${orderIds})
            ORDER BY id ASC
          `
        : [];
    const itemsByOrder = new Map<string, Array<Record<string, any>>>();
    for (const it of orderItemsRows) {
      const oid = String(it.orderId);
      const list = itemsByOrder.get(oid) || [];
      const qty = Number(it.quantity || 1);
      const unitP = Number(it.unitPrice ?? it.price ?? 0);
      list.push({
        id: String(it.id),
        productId: String(it.productId || ''),
        name: String(it.productNameSnapshot || 'Item'),
        size: String(it.size || ''),
        quantity: qty,
        unitPrice: unitP,
        totalPrice: Number(it.totalPrice ?? unitP * qty),
      });
      itemsByOrder.set(oid, list);
    }

    const totalSpent = userOrders
      .filter((o) => ['paid', 'completed'].includes(String(o.paymentStatus || '').toLowerCase()))
      .reduce((s, o) => s + Number(o.total || 0), 0);

    return {
      status: 200,
      body: {
        customer: {
          id: String(u.id),
          fullName: String(u.fullName || '').trim() || String(u.email || '').split('@')[0] || '—',
          email: String(u.email || ''),
          phone: String(u.phone || ''),
          role: String(u.role || 'CUSTOMER'),
          authProvider: String(u.id).startsWith('guest_') ? 'guest' : String(u.authProvider || 'email'),
          notes: String(u.notes || ''),
          visitCount: Number(u.visitCount || 0),
          loginCount: Number(u.loginCount || 0),
          lastVisitedAt: u.lastVisitedAt ? toIso(u.lastVisitedAt) : null,
          lastLoginAt: u.lastLoginAt ? toIso(u.lastLoginAt) : null,
          totalSpent,
          createdAt: toIso(u.createdAt),
          orders: userOrders.map((o) => ({
            id: String(o.id),
            publicOrderId: String(o.publicOrderId || `#${o.id}`),
            status: String(o.status || 'pending'),
            paymentStatus: String(o.paymentStatus || 'pending'),
            total: Number(o.total || 0),
            createdAt: toIso(o.createdAt),
            items: itemsByOrder.get(String(o.id)) || [],
          })),
        },
      },
    };
  }

  const customerNotesMatch = path.match(/^admin\/customers\/([^/]+)\/notes$/);
  if (customerNotesMatch && method === 'PATCH') {
    const id = decodeURIComponent(customerNotesMatch[1]);
    const b = await readJson();
    await sql`UPDATE public."User" SET notes = ${String(b?.notes ?? '')}, "updatedAt" = NOW() WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  if (path === 'admin/bulk-orders' && method === 'GET') {
    const orders = await sql`SELECT * FROM public."BulkOrderRequest" ORDER BY "createdAt" DESC`;
    return { status: 200, body: { orders } };
  }

  const bulkMatch = path.match(/^admin\/bulk-orders\/([^/]+)$/);
  if (bulkMatch && method === 'GET') {
    const id = decodeURIComponent(bulkMatch[1]);
    const rows = await sql`SELECT * FROM public."BulkOrderRequest" WHERE id = ${id} LIMIT 1`;
    if (!rows[0]) return { status: 404, body: { error: 'Bulk order not found' } };
    const [items, quotes, messages] = await Promise.all([
      sql`SELECT * FROM public."BulkOrderItem" WHERE "bulkOrderRequestId" = ${id}`,
      sql`SELECT * FROM public."BulkOrderQuote" WHERE "bulkOrderRequestId" = ${id} ORDER BY "createdAt" DESC`,
      sql`SELECT * FROM public."BulkOrderMessage" WHERE "bulkOrderRequestId" = ${id} ORDER BY "createdAt" ASC`,
    ]);
    return { status: 200, body: { request: { ...rows[0], items, quotes, messages } } };
  }

  if (bulkMatch && method === 'PATCH') {
    const id = decodeURIComponent(bulkMatch[1]);
    const b = await readJson();
    await sql`
      UPDATE public."BulkOrderRequest"
      SET status = COALESCE(${b?.status !== undefined ? String(b.status) : null}, status),
          "adminNotes" = COALESCE(${b?.adminNotes !== undefined ? String(b.adminNotes) : null}, "adminNotes"),
          "updatedAt" = NOW()
      WHERE id = ${id}
    `;
    return { status: 200, body: { ok: true } };
  }

  if (path === 'admin/contact' && method === 'GET') {
    const submissions = await sql`SELECT * FROM public."ContactSubmission" ORDER BY "createdAt" DESC`;
    return { status: 200, body: { submissions } };
  }

  const contactMatch = path.match(/^admin\/contact\/([^/]+)$/);
  if (contactMatch && method === 'PATCH') {
    const id = decodeURIComponent(contactMatch[1]);
    const b = await readJson();
    await sql`UPDATE public."ContactSubmission" SET status = ${String(b?.status || 'resolved')}, "updatedAt" = NOW() WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  if (contactMatch && method === 'DELETE') {
    const id = decodeURIComponent(contactMatch[1]);
    await sql`DELETE FROM public."ContactSubmission" WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  if (path === 'admin/coupons' && method === 'GET') {
    const coupons = await sql`SELECT * FROM public."Coupon" ORDER BY "createdAt" DESC`;
    return { status: 200, body: { coupons } };
  }

  if (path === 'admin/coupons' && method === 'POST') {
    const b = await readJson();
    const id = makeId('cpn');
    const [created] = await sql`
      INSERT INTO public."Coupon" (id, code, "discountType", "discountValue", "isActive", "maxUses", "minOrderValue", "createdAt", "updatedAt")
      VALUES (
        ${id}, ${String(b?.code || '').toUpperCase().trim()},
        ${String(b?.discountType || 'percentage')}, ${Number(b?.discountValue || 10)},
        ${b?.isActive !== false}, ${b?.maxUses ? Number(b.maxUses) : null},
        ${Number(b?.minOrderValue || 0)}, NOW(), NOW()
      ) RETURNING *
    `;
    return { status: 201, body: { ok: true, coupon: created } };
  }

  const couponMatch = path.match(/^admin\/coupons\/([^/]+)$/);
  if (couponMatch && method === 'PATCH') {
    const id = decodeURIComponent(couponMatch[1]);
    const b = await readJson();
    await sql`
      UPDATE public."Coupon"
      SET "isActive" = COALESCE(${b?.isActive !== undefined ? Boolean(b.isActive) : null}, "isActive"),
          "discountValue" = COALESCE(${b?.discountValue !== undefined ? Number(b.discountValue) : null}, "discountValue"),
          "updatedAt" = NOW()
      WHERE id = ${id}
    `;
    return { status: 200, body: { ok: true } };
  }

  if (couponMatch && method === 'DELETE') {
    const id = decodeURIComponent(couponMatch[1]);
    await sql`DELETE FROM public."Coupon" WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  if (path === 'admin/limited-edition' && method === 'GET') {
    const [products, editions] = await Promise.all([
      sql`SELECT * FROM public."Product" ORDER BY name ASC`,
      sql`SELECT * FROM public."LimitedEdition" ORDER BY "createdAt" DESC`,
    ]);
    return { status: 200, body: { products, editions } };
  }

  const leToggleMatch = path.match(/^admin\/limited-edition\/([^/]+)\/toggle$/);
  if (leToggleMatch && method === 'PATCH') {
    const id = decodeURIComponent(leToggleMatch[1]);
    await sql`UPDATE public."LimitedEdition" SET enabled = NOT enabled, "updatedAt" = NOW() WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  const leDeleteMatch = path.match(/^admin\/limited-edition\/([^/]+)$/);
  if (leDeleteMatch && method === 'DELETE') {
    const id = decodeURIComponent(leDeleteMatch[1]);
    await sql`DELETE FROM public."LimitedEdition" WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  if (path === 'admin/magazines' && method === 'GET') {
    const [templates, designs] = await Promise.all([
      sql`SELECT * FROM public."CustomizationTemplate"`,
      sql`SELECT * FROM public."CustomizerDesign" ORDER BY "createdAt" DESC LIMIT 50`,
    ]);
    return {
      status: 200,
      body: {
        templates,
        savedCount: designs.length,
        catalogueCount: templates.length,
        projects: designs,
      },
    };
  }

  if (path === 'wall-studio/layouts' && method === 'GET') {
    const layouts = await sql`SELECT * FROM public."WallLayout" ORDER BY "sortOrder" ASC, "createdAt" DESC`;
    return { status: 200, body: { success: true, layouts } };
  }

  if (path === 'wall-studio/layouts' && method === 'POST') {
    const b = await readJson();
    const id = String(b?.id || makeId('wall'));
    const slug = String(b?.slug || id);
    const [layout] = await sql`
      INSERT INTO public."WallLayout" (
        id, name, slug, description, badge, "wallWidthMm", "wallHeightMm",
        "coverageLabel", "physicalPrintCount", "logicalArtworkCount", "recommendedRoom",
        "recommendedWallWidth", "recommendedThemes", "basePrice", "compareAtPrice",
        slots, "splitGroups", published, version, "previewImage", "sortOrder", "createdAt", "updatedAt"
      ) VALUES (
        ${id}, ${String(b?.name || 'Custom Wall')}, ${slug}, ${String(b?.description || '')},
        ${String(b?.badge || '')}, ${Number(b?.wallWidthMm || 1200)}, ${Number(b?.wallHeightMm || 900)},
        ${String(b?.coverageLabel || '')}, ${Number(b?.physicalPrintCount || 1)}, ${Number(b?.logicalArtworkCount || 1)},
        ${String(b?.recommendedRoom || 'Living Room')}, ${String(b?.recommendedWallWidth || '')},
        ${Array.isArray(b?.recommendedThemes) ? b.recommendedThemes : []},
        ${Number(b?.basePrice || 0)}, ${b?.compareAtPrice ? Number(b.compareAtPrice) : null},
        ${JSON.stringify(b?.slots || [])}::jsonb, ${JSON.stringify(b?.splitGroups || [])}::jsonb,
        ${Boolean(b?.published)}, ${Number(b?.version || 1)}, ${b?.previewImage ? String(b.previewImage) : null},
        ${Number(b?.sortOrder || 0)}, NOW(), NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        "basePrice" = EXCLUDED."basePrice",
        slots = EXCLUDED.slots,
        "splitGroups" = EXCLUDED."splitGroups",
        published = EXCLUDED.published,
        "updatedAt" = NOW()
      RETURNING *
    `;
    return { status: 200, body: { success: true, layout } };
  }

  if (path === 'admin/staff' && method === 'GET') {
    if (!actor?.isAdmin) return { status: 403, body: { error: 'Forbidden' } };
    const staff = await sql`
      SELECT id, email, "fullName", role, "createdAt"
      FROM public."User"
      WHERE role IN ('ADMIN', 'STAFF')
      ORDER BY "createdAt" ASC
    `;
    return { status: 200, body: { staff } };
  }

  if (path === 'admin/staff/promote' && method === 'POST') {
    if (!actor?.isAdmin) return { status: 403, body: { error: 'Forbidden' } };
    const b = await readJson();
    const email = String(b?.email || '').trim().toLowerCase();
    if (!email) return { status: 400, body: { error: 'Email is required' } };
    await sql`UPDATE public."User" SET role = 'STAFF', "updatedAt" = NOW() WHERE LOWER(email) = ${email}`;
    return { status: 200, body: { ok: true } };
  }

  const staffRoleMatch = path.match(/^admin\/staff\/([^/]+)\/role$/);
  if (staffRoleMatch && method === 'PATCH') {
    if (!actor?.isAdmin) return { status: 403, body: { error: 'Forbidden' } };
    const id = decodeURIComponent(staffRoleMatch[1]);
    const b = await readJson();
    const role = String(b?.role || 'CUSTOMER').toUpperCase();
    await sql`UPDATE public."User" SET role = ${role}, "updatedAt" = NOW() WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  if (path === 'admin/settings' && method === 'GET') {
    if (!actor?.isAdmin) return { status: 403, body: { error: 'Forbidden' } };
    const [settingsRows, shippingZones] = await Promise.all([
      sql`SELECT * FROM public."StoreSettings" WHERE id = 'singleton' LIMIT 1`,
      sql`SELECT * FROM public."ShippingZone" ORDER BY "createdAt" ASC`,
    ]);
    const settings = settingsRows[0] || {
      id: 'singleton',
      storeName: 'Fregoro Studios',
      contactEmail: 'fregorostudios@gmail.com',
      logoUrl: null,
      taxRate: 18,
      newOrderEmail: true,
    };
    return { status: 200, body: { settings, shippingZones } };
  }

  if (path === 'admin/settings' && method === 'PUT') {
    if (!actor?.isAdmin) return { status: 403, body: { error: 'Forbidden' } };
    const b = await readJson();
    const [updated] = await sql`
      INSERT INTO public."StoreSettings" (id, "storeName", "contactEmail", "logoUrl", "taxRate", "newOrderEmail", "updatedAt")
      VALUES (
        'singleton',
        ${String(b?.storeName || 'Fregoro Studios')},
        ${String(b?.contactEmail || 'fregorostudios@gmail.com')},
        ${b?.logoUrl ? String(b.logoUrl) : null},
        ${Number(b?.taxRate ?? 18)},
        ${b?.newOrderEmail !== false},
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        "storeName" = EXCLUDED."storeName",
        "contactEmail" = EXCLUDED."contactEmail",
        "logoUrl" = EXCLUDED."logoUrl",
        "taxRate" = EXCLUDED."taxRate",
        "newOrderEmail" = EXCLUDED."newOrderEmail",
        "updatedAt" = NOW()
      RETURNING *
    `;
    return { status: 200, body: { ok: true, settings: updated } };
  }

  if (path === 'admin/shipping-zones' && method === 'POST') {
    if (!actor?.isAdmin) return { status: 403, body: { error: 'Forbidden' } };
    const b = await readJson();
    const id = makeId('zone');
    const [zone] = await sql`
      INSERT INTO public."ShippingZone" (id, name, states, "rateType", "rateValue", "createdAt")
      VALUES (
        ${id},
        ${String(b?.name || 'Zone')},
        ${Array.isArray(b?.states) ? b.states.map(String) : []},
        ${String(b?.rateType || 'flat')},
        ${Number(b?.rateValue || 0)},
        NOW()
      ) RETURNING *
    `;
    return { status: 201, body: { ok: true, zone } };
  }

  const zoneMatch = path.match(/^admin\/shipping-zones\/([^/]+)$/);
  if (zoneMatch && method === 'DELETE') {
    if (!actor?.isAdmin) return { status: 403, body: { error: 'Forbidden' } };
    const id = decodeURIComponent(zoneMatch[1]);
    await sql`DELETE FROM public."ShippingZone" WHERE id = ${id}`;
    return { status: 200, body: { ok: true } };
  }

  return null;
}
