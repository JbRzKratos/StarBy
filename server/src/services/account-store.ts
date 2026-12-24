import crypto from 'node:crypto';
import { getPostgresSql } from '../db';
import type { AuthActor } from '../middleware/auth';

let accountSchemaPromise: Promise<void> | null = null;

export async function ensurePgAccountSchema(): Promise<boolean> {
  const sql = getPostgresSql();
  if (!sql) return false;
  if (!accountSchemaPromise) {
    accountSchemaPromise = (async () => {
      try {
        await sql`ALTER TABLE public."Address" ADD COLUMN IF NOT EXISTS label TEXT DEFAULT 'Home' NOT NULL`;
        await sql`ALTER TABLE public."WishlistItem" ADD COLUMN IF NOT EXISTS "sessionId" TEXT`;
        await sql`ALTER TABLE public."WishlistItem" ALTER COLUMN "userId" DROP NOT NULL`;
        await sql`ALTER TABLE public."WishlistItem" DROP CONSTRAINT IF EXISTS "WishlistItem_productId_fkey"`;
        await sql`ALTER TABLE public."CustomizerDesign" ADD COLUMN IF NOT EXISTS "sessionId" TEXT`;
        await sql`ALTER TABLE public."CustomizerDesign" ADD COLUMN IF NOT EXISTS "garmentType" TEXT DEFAULT 'regular-t-shirt'`;
      } catch (err) {
        accountSchemaPromise = null;
        console.warn('[AccountStore] Schema ensure error:', err);
      }
    })();
  }
  await accountSchemaPromise;
  return true;
}

export async function resolvePgUserId(user: AuthActor | null): Promise<string | null> {
  if (!user) return null;
  if (user.supabaseId) return user.supabaseId;

  const sql = getPostgresSql();
  if (!sql || !user.email) return null;

  try {
    const rows = await sql<{ id: string }[]>`
      SELECT id FROM public."User"
      WHERE LOWER(email) = ${user.email.toLowerCase()}
      LIMIT 1
    `;
    return rows[0]?.id || null;
  } catch (err) {
    console.warn('[AccountStore] resolvePgUserId failed:', err);
    return null;
  }
}

// ── Wishlist ──────────────────────────────────────────────────────────────────

export async function getPgWishlistItems(
  pgUserId: string | null,
  sessionId: string,
): Promise<string[] | null> {
  const sql = getPostgresSql();
  if (!sql) return null;
  await ensurePgAccountSchema();

  try {
    const rows = pgUserId
      ? await sql<{ productId: string }[]>`
          SELECT DISTINCT "productId"
          FROM public."WishlistItem"
          WHERE "userId" = ${pgUserId} OR "sessionId" = ${sessionId}
        `
      : await sql<{ productId: string }[]>`
          SELECT DISTINCT "productId"
          FROM public."WishlistItem"
          WHERE "sessionId" = ${sessionId}
        `;
    return rows.map((r) => String(r.productId)).filter(Boolean);
  } catch (err) {
    console.warn('[AccountStore] getPgWishlistItems failed:', err);
    return null;
  }
}

export async function togglePgWishlistItem(
  pgUserId: string | null,
  sessionId: string,
  productId: string,
): Promise<string[] | null> {
  const sql = getPostgresSql();
  if (!sql) return null;
  await ensurePgAccountSchema();

  try {
    const existing = pgUserId
      ? await sql<{ id: string }[]>`
          SELECT id FROM public."WishlistItem"
          WHERE "productId" = ${productId}
            AND ("userId" = ${pgUserId} OR "sessionId" = ${sessionId})
        `
      : await sql<{ id: string }[]>`
          SELECT id FROM public."WishlistItem"
          WHERE "productId" = ${productId}
            AND "sessionId" = ${sessionId}
        `;

    if (existing.length > 0) {
      const ids = existing.map((r) => r.id);
      await sql`
        DELETE FROM public."WishlistItem"
        WHERE id = ANY(${ids})
      `;
    } else {
      const id = `wish_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      await sql`
        INSERT INTO public."WishlistItem" (id, "userId", "sessionId", "productId", "createdAt")
        VALUES (${id}, ${pgUserId}, ${sessionId}, ${productId}, NOW())
      `;
    }

    return await getPgWishlistItems(pgUserId, sessionId);
  } catch (err) {
    console.warn('[AccountStore] togglePgWishlistItem failed:', err);
    return null;
  }
}

// ── Orders ────────────────────────────────────────────────────────────────────

export async function listPgAccountOrders(
  pgUserId: string | null,
  userEmail: string | null,
): Promise<any[] | null> {
  const sql = getPostgresSql();
  if (!sql) return null;
  if (!pgUserId && !userEmail) return [];

  try {
    const cleanEmail = (userEmail || '').toLowerCase().trim();
    const rows =
      pgUserId && cleanEmail
        ? await sql<any[]>`
            SELECT
              id, "userId", total, status, "paymentStatus", "shippingAddress",
              "couponCode", discount, "shippingMethod", currency,
              "paymentGatewayOrderId", "paymentGatewayPaymentId", "paymentProvider",
              "publicOrderId", "shippingFee", subtotal, tax, "createdAt"
            FROM public."Order"
            WHERE "userId" = ${pgUserId}
               OR LOWER(COALESCE("shippingAddress"->>'email', '')) = ${cleanEmail}
            ORDER BY "createdAt" DESC
            LIMIT 100
          `
        : pgUserId
          ? await sql<any[]>`
              SELECT
                id, "userId", total, status, "paymentStatus", "shippingAddress",
                "couponCode", discount, "shippingMethod", currency,
                "paymentGatewayOrderId", "paymentGatewayPaymentId", "paymentProvider",
                "publicOrderId", "shippingFee", subtotal, tax, "createdAt"
              FROM public."Order"
              WHERE "userId" = ${pgUserId}
              ORDER BY "createdAt" DESC
              LIMIT 100
            `
          : await sql<any[]>`
              SELECT
                id, "userId", total, status, "paymentStatus", "shippingAddress",
                "couponCode", discount, "shippingMethod", currency,
                "paymentGatewayOrderId", "paymentGatewayPaymentId", "paymentProvider",
                "publicOrderId", "shippingFee", subtotal, tax, "createdAt"
              FROM public."Order"
              WHERE LOWER(COALESCE("shippingAddress"->>'email', '')) = ${cleanEmail}
              ORDER BY "createdAt" DESC
              LIMIT 100
            `;

    if (rows.length === 0) return [];

    const orderIds = rows.map((r) => String(r.id));
    const itemRows = await sql<any[]>`
      SELECT
        id, "orderId", "productId", "variantId", quantity, price, size,
        customization, "productNameSnapshot", "skuSnapshot", "totalPrice", "unitPrice", "createdAt"
      FROM public."OrderItem"
      WHERE "orderId" = ANY(${orderIds})
      ORDER BY "createdAt" ASC
    `;

    const itemsByOrder = new Map<string, any[]>();
    for (const it of itemRows) {
      const oid = String(it.orderId);
      const list = itemsByOrder.get(oid) || [];
      const custom = typeof it.customization === 'string'
        ? (() => { try { return JSON.parse(it.customization); } catch { return null; } })()
        : (it.customization || null);
      list.push({
        id: String(it.id),
        orderId: oid,
        productId: String(it.productId || ''),
        variantId: it.variantId ? String(it.variantId) : null,
        productName: String(it.productNameSnapshot || 'Product'),
        variantName: String(it.skuSnapshot || ''),
        size: String(it.size || 'Standard'),
        unitPrice: Number(it.unitPrice ?? it.price ?? 0),
        quantity: Number(it.quantity || 1),
        totalPrice: Number(it.totalPrice ?? it.price ?? 0),
        customization: custom,
      });
      itemsByOrder.set(oid, list);
    }

    return rows.map((ord) => {
      const addr =
        typeof ord.shippingAddress === 'string'
          ? (() => { try { return JSON.parse(ord.shippingAddress); } catch { return {}; } })()
          : (ord.shippingAddress || {});
      return {
        id: String(ord.id),
        publicOrderId: String(ord.publicOrderId || ord.id),
        userId: ord.userId ? String(ord.userId) : null,
        customerName: String(addr.name || ''),
        customerEmail: String(addr.email || ''),
        customerPhone: String(addr.phone || ''),
        shippingAddress: addr,
        couponCode: ord.couponCode || null,
        discount: Number(ord.discount || 0),
        subtotal: Number(ord.subtotal || 0),
        shippingFee: Number(ord.shippingFee || 0),
        total: Number(ord.total || 0),
        tax: Number(ord.tax || 0),
        currency: String(ord.currency || 'INR'),
        paymentProvider: String(ord.paymentProvider || 'cashfree'),
        paymentStatus: String(ord.paymentStatus || 'pending'),
        orderStatus: String(ord.status || 'placed'),
        shippingMethod: String(ord.shippingMethod || 'standard'),
        createdAt: ord.createdAt,
        items: itemsByOrder.get(String(ord.id)) || [],
      };
    });
  } catch (err) {
    console.warn('[AccountStore] listPgAccountOrders failed:', err);
    return null;
  }
}

// ── Addresses ─────────────────────────────────────────────────────────────────

export async function listPgAddresses(pgUserId: string): Promise<any[] | null> {
  const sql = getPostgresSql();
  if (!sql) return null;
  await ensurePgAccountSchema();

  try {
    const rows = await sql<any[]>`
      SELECT id, "userId", label, name, phone, street, city, state, zip, country, "isDefault", "createdAt"
      FROM public."Address"
      WHERE "userId" = ${pgUserId}
      ORDER BY "isDefault" DESC, "createdAt" DESC
    `;
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.userId),
      label: String(r.label || 'Home'),
      name: String(r.name || ''),
      phone: String(r.phone || ''),
      street: String(r.street || ''),
      city: String(r.city || ''),
      state: String(r.state || ''),
      zip: String(r.zip || ''),
      country: String(r.country || 'India'),
      isDefault: Boolean(r.isDefault),
      createdAt: r.createdAt,
    }));
  } catch (err) {
    console.warn('[AccountStore] listPgAddresses failed:', err);
    return null;
  }
}

export async function createPgAddress(
  pgUserId: string,
  body: {
    label: string;
    name: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
    isDefault: boolean;
  },
): Promise<any | null> {
  const sql = getPostgresSql();
  if (!sql) return null;
  await ensurePgAccountSchema();

  try {
    if (body.isDefault) {
      await sql`
        UPDATE public."Address"
        SET "isDefault" = false, "updatedAt" = NOW()
        WHERE "userId" = ${pgUserId}
      `;
    }

    const id = `addr_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const [created] = await sql<any[]>`
      INSERT INTO public."Address" (
        id, "userId", label, name, phone, street, city, state, zip, country, "isDefault", "createdAt", "updatedAt"
      ) VALUES (
        ${id}, ${pgUserId}, ${body.label}, ${body.name}, ${body.phone},
        ${body.street}, ${body.city}, ${body.state}, ${body.zip}, ${body.country}, ${body.isDefault},
        NOW(), NOW()
      )
      RETURNING id, "userId", label, name, phone, street, city, state, zip, country, "isDefault", "createdAt"
    `;

    return created
      ? {
          id: String(created.id),
          userId: String(created.userId),
          label: String(created.label || 'Home'),
          name: String(created.name || ''),
          phone: String(created.phone || ''),
          street: String(created.street || ''),
          city: String(created.city || ''),
          state: String(created.state || ''),
          zip: String(created.zip || ''),
          country: String(created.country || 'India'),
          isDefault: Boolean(created.isDefault),
          createdAt: created.createdAt,
        }
      : null;
  } catch (err) {
    console.warn('[AccountStore] createPgAddress failed:', err);
    return null;
  }
}

export async function deletePgAddress(pgUserId: string, addressId: string): Promise<boolean | null> {
  const sql = getPostgresSql();
  if (!sql) return null;
  await ensurePgAccountSchema();

  try {
    await sql`
      DELETE FROM public."Address"
      WHERE id = ${addressId} AND "userId" = ${pgUserId}
    `;
    return true;
  } catch (err) {
    console.warn('[AccountStore] deletePgAddress failed:', err);
    return null;
  }
}

// ── Saved Custom Designs ──────────────────────────────────────────────────────

export async function listPgSavedDesigns(
  pgUserId: string | null,
  sessionId: string,
): Promise<any[] | null> {
  const sql = getPostgresSql();
  if (!sql) return null;
  await ensurePgAccountSchema();

  try {
    const rows = pgUserId
      ? await sql<any[]>`
          SELECT id, "userId", "sessionId", title, "productId", "garmentType", "previewUrl", "canvasState", "createdAt"
          FROM public."CustomizerDesign"
          WHERE "userId" = ${pgUserId} OR "sessionId" = ${sessionId}
          ORDER BY "createdAt" DESC
          LIMIT 100
        `
      : await sql<any[]>`
          SELECT id, "userId", "sessionId", title, "productId", "garmentType", "previewUrl", "canvasState", "createdAt"
          FROM public."CustomizerDesign"
          WHERE "sessionId" = ${sessionId}
          ORDER BY "createdAt" DESC
          LIMIT 100
        `;

    return rows.map((r) => {
      const state =
        typeof r.canvasState === 'string'
          ? (() => { try { return JSON.parse(r.canvasState); } catch { return {}; } })()
          : (r.canvasState || {});
      return {
        id: String(r.id),
        userId: r.userId ? String(r.userId) : null,
        sessionId: r.sessionId ? String(r.sessionId) : null,
        title: String(r.title || 'My Design'),
        productId: String(r.productId || 'clothing-mockup'),
        garmentType: String(r.garmentType || state.garmentType || 'regular-t-shirt'),
        previewUrl: String(r.previewUrl || ''),
        configData: state,
        createdAt: r.createdAt,
      };
    });
  } catch (err) {
    console.warn('[AccountStore] listPgSavedDesigns failed:', err);
    return null;
  }
}

export async function createPgSavedDesign(
  pgUserId: string | null,
  sessionId: string,
  body: {
    title: string;
    productId: string;
    garmentType: string;
    previewUrl: string;
    configData: Record<string, unknown>;
  },
): Promise<any | null> {
  const sql = getPostgresSql();
  if (!sql) return null;
  await ensurePgAccountSchema();

  try {
    const id = `dsn_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const payloadJson = JSON.stringify({
      ...(body.configData || {}),
      garmentType: body.garmentType,
    });

    const [created] = await sql<any[]>`
      INSERT INTO public."CustomizerDesign" (
        id, "userId", "sessionId", title, "productId", "garmentType", "previewUrl", "canvasState", "createdAt"
      ) VALUES (
        ${id}, ${pgUserId}, ${sessionId}, ${body.title}, ${body.productId},
        ${body.garmentType}, ${body.previewUrl || ''}, ${payloadJson}::jsonb, NOW()
      )
      RETURNING id, "userId", "sessionId", title, "productId", "garmentType", "previewUrl", "canvasState", "createdAt"
    `;

    return created
      ? {
          id: String(created.id),
          userId: created.userId ? String(created.userId) : null,
          sessionId: created.sessionId ? String(created.sessionId) : null,
          title: String(created.title || body.title),
          productId: String(created.productId || body.productId),
          garmentType: String(created.garmentType || body.garmentType),
          previewUrl: String(created.previewUrl || ''),
          configData: body.configData,
          createdAt: created.createdAt,
        }
      : null;
  } catch (err) {
    console.warn('[AccountStore] createPgSavedDesign failed:', err);
    return null;
  }
}
