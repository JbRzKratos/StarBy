import { eq } from 'drizzle-orm';
import type { Context, Next } from 'hono';
import { db, getPostgresSql } from '../db';
import {
  limitedEditions as limitedEditionsTable,
  limitedEditionStock as limitedEditionStockTable,
  magazineTemplates as magazineTemplatesTable,
  products as productsTable,
  productVariants as productVariantsTable,
  wallLayouts as wallLayoutsTable,
} from '../db/schema';
import { getActorFromRequest, type AuthActor } from '../middleware/auth';
import {
  getLiveLimitedEditions,
  getLiveMagazineTemplates,
  getLiveProductBySlugOrId,
  getLiveProducts,
  invalidateCatalogCache,
} from './catalog';
import { sendTransactionalEmail, getAdminContactEmail, escapeEmailHtml, getEmailBaseUrl } from './email';

function shiftSizePricesMap(
  oldSizePrices: unknown,
  oldBasePrice: number,
  newBasePrice: number,
): Record<string, number> | null {
  if (!oldSizePrices || typeof oldSizePrices !== 'object') return null;
  const record = oldSizePrices as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length === 0) return null;

  const updated: Record<string, number> = {};
  for (const key of keys) {
    const val = Number(record[key]);
    if (!Number.isFinite(val)) continue;
    const isExtended = key === '2XL' || key === 'XXL' || key === '3XL' || key === 'XXXL';
    if (isExtended && oldBasePrice > 0) {
      const delta = Math.max(0, Math.round(val - oldBasePrice));
      updated[key] = newBasePrice + delta;
    } else {
      updated[key] = newBasePrice;
    }
  }
  return Object.keys(updated).length > 0 ? updated : null;
}

function normalizeMap(val: unknown): Record<string, unknown> {
  if (!val || typeof val !== 'object') return {};
  return Object.fromEntries(
    Object.entries(val as Record<string, unknown>)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .sort(([a], [b]) => a.localeCompare(b)),
  );
}

async function ensurePgMagazineTemplateTable(sql: NonNullable<ReturnType<typeof getPostgresSql>>) {
  await sql`
    CREATE TABLE IF NOT EXISTS public."MagazineTemplate" (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT DEFAULT 'fashion' NOT NULL,
      description TEXT DEFAULT '' NOT NULL,
      "coverImage" TEXT,
      badge TEXT DEFAULT 'NEW',
      price INTEGER DEFAULT 499 NOT NULL,
      pages JSONB DEFAULT '[]'::jsonb NOT NULL,
      "createdAt" TIMESTAMPTZ DEFAULT NOW() NOT NULL,
      "updatedAt" TIMESTAMPTZ DEFAULT NOW() NOT NULL
    )
  `;
}

async function syncWallLayoutPricePg(
  sql: NonNullable<ReturnType<typeof getPostgresSql>>,
  productId: string,
  productSlug: string,
  newBasePrice: number,
) {
  const cleanSlug = productSlug.replace(/^wall-layout-/, '').replace(/^wall_/, '');
  const cleanId = productId.replace(/^wall_/, '');
  await sql`
    UPDATE public."WallLayout"
    SET "basePrice" = ${newBasePrice}, "updatedAt" = NOW()
    WHERE slug = ${cleanSlug} OR id = ${cleanId} OR id = ${productId}
  `.catch(() => {});
  await db
    .update(wallLayoutsTable)
    .set({ basePrice: newBasePrice, updatedAt: new Date() })
    .where(eq(wallLayoutsTable.slug, cleanSlug))
    .catch(() => {});
}

export async function adminPostgresExtensionsMiddleware(c: Context, next: Next) {
  const method = c.req.method.toUpperCase();
  const fullPath = c.req.path;
  const subPath = fullPath.replace(/^\/api\/admin\/?/, '');
  const sql = getPostgresSql();

  if (!sql) {
    await next();
    if (method !== 'GET' && c.res.status < 400) {
      invalidateCatalogCache();
    }
    return;
  }

  // Only intercept the specific admin endpoints that Postgres `handlePostgresAdminApi`
  // previously missed or handled incompatibly. Everything else delegates downstream
  // and still gets automatic catalog cache invalidation on mutation.
  const actor = async (): Promise<AuthActor | null> =>
    getActorFromRequest(c.req.header('authorization'));

  // 0. Live Postgres Admin Product reads (so Wall Studio layouts, Posters & price overrides match DB)
  if (subPath === 'products' && method === 'GET') {
    const staff = await actor();
    if (!staff?.isStaff) return c.json({ error: 'Unauthorized' }, 401);
    const catalog = await getLiveProducts({ limit: 5000 });
    return c.json({
      products: catalog.products,
      categories: catalog.categories.map((cat) => ({ slug: cat.slug, name: cat.name })),
    });
  }

  const getProductMatch = subPath.match(/^products\/([^/]+)$/);
  if (getProductMatch && method === 'GET') {
    const staff = await actor();
    if (!staff?.isStaff) return c.json({ error: 'Unauthorized' }, 401);
    const id = decodeURIComponent(getProductMatch[1]);
    const [found, catalog] = await Promise.all([
      getLiveProductBySlugOrId(id),
      getLiveProducts({ limit: 1 }),
    ]);
    if (!found) return c.json({ error: 'Product not found' }, 404);
    return c.json({
      product: found.product,
      categories: catalog.categories.map((cat) => ({ slug: cat.slug, name: cat.name })),
    });
  }

  // 1. Batch category price update: POST /api/admin/products/batch-price
  if (subPath === 'products/batch-price' && method === 'POST') {
    const admin = await actor();
    if (!admin?.isAdmin) return c.json({ error: 'Forbidden' }, 403);

    const b = (await c.req.json().catch(() => ({}))) as {
      categorySlug?: string | string[];
      newBasePrice?: number;
      basePrice?: number;
      productIds?: string[];
      syncVariants?: boolean;
    };
    const sanitized = Math.max(0, Math.round(Number(b.newBasePrice ?? b.basePrice ?? 0)));
    const syncVars = b.syncVariants !== false;

    let matchingRows: Array<Record<string, any>> = [];
    if (Array.isArray(b.productIds) && b.productIds.length > 0) {
      matchingRows = await sql`
        SELECT id, slug, "categorySlug", "basePrice", "sizePrices"
        FROM public."Product"
        WHERE id = ANY(${b.productIds})
      `;
    } else if (b.categorySlug) {
      const requested = (Array.isArray(b.categorySlug) ? b.categorySlug : [b.categorySlug]).map(String);
      const slugs = new Set(requested);
      if (slugs.has('tees')) slugs.add('oversized-tees');
      const slugList = Array.from(slugs);
      matchingRows = await sql`
        SELECT id, slug, "categorySlug", "basePrice", "sizePrices"
        FROM public."Product"
        WHERE "categorySlug" = ANY(${slugList})
      `;
    }

    for (const row of matchingRows) {
      const shiftedSizePrices = shiftSizePricesMap(
        row.sizePrices,
        Number(row.basePrice || 0),
        sanitized,
      );
      if (shiftedSizePrices) {
        await sql`
          UPDATE public."Product"
          SET "basePrice" = ${sanitized},
              "sizePrices" = ${JSON.stringify(shiftedSizePrices)}::jsonb,
              "updatedAt" = NOW()
          WHERE id = ${row.id}
        `;
      } else {
        await sql`
          UPDATE public."Product"
          SET "basePrice" = ${sanitized}, "updatedAt" = NOW()
          WHERE id = ${row.id}
        `;
      }
      if (syncVars) {
        await sql`
          UPDATE public."ProductVariant"
          SET price = ${sanitized}
          WHERE "productId" = ${row.id}
        `;
      }
      if (row.categorySlug === 'wall-studio' || String(row.id).startsWith('wall_')) {
        await syncWallLayoutPricePg(sql, String(row.id), String(row.slug || row.id), sanitized);
      }

      // Keep PGlite mirror aligned
      await db
        .update(productsTable)
        .set({
          basePrice: sanitized,
          ...(shiftedSizePrices ? { sizePrices: shiftedSizePrices } : {}),
          updatedAt: new Date(),
        })
        .where(eq(productsTable.id, String(row.id)))
        .catch(() => {});
      if (syncVars) {
        await db
          .update(productVariantsTable)
          .set({ price: sanitized })
          .where(eq(productVariantsTable.productId, String(row.id)))
          .catch(() => {});
      }
    }

    invalidateCatalogCache();
    return c.json({ ok: true, success: true, updatedCount: matchingRows.length });
  }

  // 2. Single product price update: PATCH /api/admin/products/:id/price
  const priceMatch = subPath.match(/^products\/([^/]+)\/price$/);
  if (priceMatch && method === 'PATCH') {
    const admin = await actor();
    if (!admin?.isAdmin) return c.json({ error: 'Forbidden: Admin access required' }, 403);
    const id = decodeURIComponent(priceMatch[1]);
    const b = (await c.req.json().catch(() => ({}))) as {
      basePrice?: number;
      syncVariants?: boolean;
    };
    const sanitized = Math.max(0, Math.round(Number(b.basePrice ?? 0)));

    const existing = await sql`
      SELECT id, slug, "categorySlug", "basePrice", "sizePrices"
      FROM public."Product" WHERE id = ${id} LIMIT 1
    `;
    if (!existing[0]) return c.json({ error: 'Product not found' }, 404);

    const shiftedSizePrices = shiftSizePricesMap(
      existing[0].sizePrices,
      Number(existing[0].basePrice || 0),
      sanitized,
    );

    const [updated] = shiftedSizePrices
      ? await sql`
          UPDATE public."Product"
          SET "basePrice" = ${sanitized},
              "sizePrices" = ${JSON.stringify(shiftedSizePrices)}::jsonb,
              "updatedAt" = NOW()
          WHERE id = ${id}
          RETURNING *
        `
      : await sql`
          UPDATE public."Product"
          SET "basePrice" = ${sanitized}, "updatedAt" = NOW()
          WHERE id = ${id}
          RETURNING *
        `;

    if (b.syncVariants) {
      await sql`UPDATE public."ProductVariant" SET price = ${sanitized} WHERE "productId" = ${id}`;
      await db
        .update(productVariantsTable)
        .set({ price: sanitized })
        .where(eq(productVariantsTable.productId, id))
        .catch(() => {});
    }

    if (existing[0].categorySlug === 'wall-studio' || id.startsWith('wall_')) {
      await syncWallLayoutPricePg(sql, id, String(existing[0].slug || id), sanitized);
    }

    await db
      .update(productsTable)
      .set({
        basePrice: sanitized,
        ...(shiftedSizePrices ? { sizePrices: shiftedSizePrices } : {}),
        updatedAt: new Date(),
      })
      .where(eq(productsTable.id, id))
      .catch(() => {});

    invalidateCatalogCache();
    return c.json({ ok: true, success: true, basePrice: sanitized, product: updated });
  }

  // 2b. Single product name update: PATCH /api/admin/products/:id/name
  const nameMatch = subPath.match(/^products\/([^/]+)\/name$/);
  if (nameMatch && method === 'PATCH') {
    const staff = await actor();
    if (!staff?.isStaff) return c.json({ error: 'Unauthorized' }, 401);
    const id = decodeURIComponent(nameMatch[1]);
    const b = (await c.req.json().catch(() => ({}))) as { name?: string };
    if (!b.name?.trim()) return c.json({ error: 'Product name cannot be empty' }, 400);
    const nextName = b.name.trim();
    const [updated] = await sql`
      UPDATE public."Product" SET name = ${nextName}, "updatedAt" = NOW() WHERE id = ${id} RETURNING *
    `;
    if (!updated) return c.json({ error: 'Product not found' }, 404);
    await db
      .update(productsTable)
      .set({ name: nextName, updatedAt: new Date() })
      .where(eq(productsTable.id, id))
      .catch(() => {});
    invalidateCatalogCache();
    return c.json({ success: true, name: nextName, product: updated });
  }

  // 2c. Single product size-pricing & stock update: PATCH /api/admin/products/:id/size-pricing
  const sizePricingMatch = subPath.match(/^products\/([^/]+)\/size-pricing$/);
  if (sizePricingMatch && method === 'PATCH') {
    const admin = await actor();
    if (!admin?.isAdmin) return c.json({ error: 'Forbidden' }, 403);
    const id = decodeURIComponent(sizePricingMatch[1]);
    const b = (await c.req.json().catch(() => ({}))) as {
      sizePrices?: Record<string, number> | null;
      sizeStock?: Record<string, unknown> | null;
    };
    const [updated] = await sql`
      UPDATE public."Product"
      SET "sizePrices" = ${b.sizePrices === undefined ? null : JSON.stringify(b.sizePrices)}::text::jsonb,
          "sizeStock" = ${b.sizeStock === undefined ? null : JSON.stringify(b.sizeStock)}::text::jsonb,
          "updatedAt" = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    if (!updated) return c.json({ error: 'Product not found' }, 404);
    await db
      .update(productsTable)
      .set({
        sizePrices: b.sizePrices ?? null,
        sizeStock: b.sizeStock ?? null,
        updatedAt: new Date(),
      })
      .where(eq(productsTable.id, id))
      .catch(() => {});
    invalidateCatalogCache();
    return c.json({ success: true, product: updated });
  }

  // 3. Full product PATCH: PATCH /api/admin/products/:id
  const productMatch = subPath.match(/^products\/([^/]+)$/);
  if (productMatch && method === 'PATCH') {
    const staff = await actor();
    if (!staff?.isStaff) return c.json({ error: 'Unauthorized' }, 401);
    const id = decodeURIComponent(productMatch[1]);
    const b = (await c.req.json().catch(() => ({}))) as Record<string, any>;

    const rows = await sql`SELECT * FROM public."Product" WHERE id = ${id} LIMIT 1`;
    if (!rows[0]) return c.json({ error: 'Product not found' }, 404);
    const existing = rows[0];

    const newBasePrice = b.basePrice !== undefined ? Math.round(Number(b.basePrice)) : Number(existing.basePrice);
    const priceChanged = b.basePrice !== undefined && newBasePrice !== Math.round(Number(existing.basePrice));
    const sizePricesChanged =
      b.sizePrices !== undefined &&
      JSON.stringify(normalizeMap(b.sizePrices)) !== JSON.stringify(normalizeMap(existing.sizePrices));
    const sizeStockChanged =
      b.sizeStock !== undefined &&
      JSON.stringify(normalizeMap(b.sizeStock)) !== JSON.stringify(normalizeMap(existing.sizeStock));

    if ((priceChanged || sizePricesChanged || sizeStockChanged) && !staff.isAdmin) {
      return c.json({ error: 'Forbidden: Only super admin can modify pricing or size stock' }, 403);
    }

    const nextName = b.name !== undefined ? String(b.name).trim() : String(existing.name);
    const nextSlug = b.slug !== undefined ? String(b.slug).trim() : String(existing.slug);
    const nextCat = b.categorySlug !== undefined ? String(b.categorySlug).trim() : String(existing.categorySlug);
    const nextTagline = b.tagline !== undefined ? String(b.tagline) : String(existing.tagline || '');
    const nextDesc = b.description !== undefined ? String(b.description) : String(existing.description || '');
    const nextCustom = b.customizable !== undefined ? Boolean(b.customizable) : Boolean(existing.customizable);
    const nextFeatured = b.featured !== undefined ? Boolean(b.featured) : Boolean(existing.featured);
    const nextTags = b.tags !== undefined ? (Array.isArray(b.tags) ? b.tags.map(String) : []) : (existing.tags || []);
    const nextSizes = b.sizes !== undefined ? (Array.isArray(b.sizes) ? b.sizes.map(String) : []) : (existing.sizes || []);
    const nextSizePrices =
      b.sizePrices !== undefined
        ? b.sizePrices
        : priceChanged
          ? shiftSizePricesMap(existing.sizePrices, Number(existing.basePrice || 0), newBasePrice)
          : existing.sizePrices;
    const nextSizeStock = b.sizeStock !== undefined ? b.sizeStock : existing.sizeStock;

    const [updated] = await sql`
      UPDATE public."Product"
      SET name = ${nextName},
          slug = ${nextSlug},
          "categorySlug" = ${nextCat},
          "basePrice" = ${newBasePrice},
          tagline = ${nextTagline},
          description = ${nextDesc},
          customizable = ${nextCustom},
          featured = ${nextFeatured},
          tags = ${nextTags},
          sizes = ${nextSizes},
          "sizePrices" = ${nextSizePrices === null ? null : JSON.stringify(nextSizePrices)}::jsonb,
          "sizeStock" = ${nextSizeStock === null ? null : JSON.stringify(nextSizeStock)}::jsonb,
          "updatedAt" = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    if (priceChanged && (nextCat === 'wall-studio' || id.startsWith('wall_'))) {
      await syncWallLayoutPricePg(sql, id, nextSlug, newBasePrice);
    }

    await db
      .update(productsTable)
      .set({
        name: nextName,
        slug: nextSlug,
        categorySlug: nextCat,
        basePrice: newBasePrice,
        tagline: nextTagline,
        description: nextDesc,
        customizable: nextCustom,
        featured: nextFeatured,
        tags: nextTags,
        sizes: nextSizes,
        sizePrices: nextSizePrices ?? null,
        sizeStock: nextSizeStock ?? null,
        updatedAt: new Date(),
      })
      .where(eq(productsTable.id, id))
      .catch(() => {});

    invalidateCatalogCache();
    return c.json({ ok: true, product: updated });
  }

  // 4. Variant PATCH returning `{ ok: true, variant }` with full fields including `images`:
  const variantMatch = subPath.match(/^variants\/([^/]+)$/);
  if (variantMatch && method === 'PATCH') {
    const staff = await actor();
    if (!staff?.isStaff) return c.json({ error: 'Unauthorized' }, 401);
    const vid = decodeURIComponent(variantMatch[1]);
    const b = (await c.req.json().catch(() => ({}))) as Record<string, any>;

    const rows = await sql`SELECT * FROM public."ProductVariant" WHERE id = ${vid} LIMIT 1`;
    if (!rows[0]) return c.json({ error: 'Variant not found' }, 404);
    const existing = rows[0];

    const nextPrice = b.price !== undefined ? Math.round(Number(b.price)) : Number(existing.price);
    if (b.price !== undefined && nextPrice !== Math.round(Number(existing.price)) && !staff.isAdmin) {
      return c.json({ error: 'Forbidden: Only super admin can update variant price' }, 403);
    }

    const nextName = b.name !== undefined ? String(b.name) : String(existing.name);
    const nextColor = b.color !== undefined ? String(b.color) : String(existing.color);
    const nextColorHex = b.colorHex !== undefined ? String(b.colorHex) : String(existing.colorHex);
    const nextImages = b.images !== undefined ? (Array.isArray(b.images) ? b.images.map(String) : []) : (existing.images || []);
    const nextInStock = b.inStock !== undefined ? Boolean(b.inStock) : Boolean(existing.inStock);
    const nextStockQty = b.stockQuantity !== undefined ? Math.max(0, Math.round(Number(b.stockQuantity))) : Number(existing.stockQuantity || 0);
    const nextReorder = b.reorderThreshold !== undefined ? Math.max(0, Math.round(Number(b.reorderThreshold))) : Number(existing.reorderThreshold || 5);

    const [updated] = await sql`
      UPDATE public."ProductVariant"
      SET name = ${nextName},
          color = ${nextColor},
          "colorHex" = ${nextColorHex},
          price = ${nextPrice},
          images = ${nextImages},
          "inStock" = ${nextInStock},
          "stockQuantity" = ${nextStockQty},
          "reorderThreshold" = ${nextReorder}
      WHERE id = ${vid}
      RETURNING *
    `;

    await db
      .update(productVariantsTable)
      .set({
        name: nextName,
        color: nextColor,
        colorHex: nextColorHex,
        price: nextPrice,
        images: nextImages,
        inStock: nextInStock,
        stockQuantity: nextStockQty,
        reorderThreshold: nextReorder,
      })
      .where(eq(productVariantsTable.id, vid))
      .catch(() => {});

    invalidateCatalogCache();
    return c.json({ ok: true, variant: updated });
  }

  // 5. Limited Edition Admin endpoints in Postgres
  if (subPath === 'limited-edition' && method === 'GET') {
    const staff = await actor();
    if (!staff?.isStaff) return c.json({ error: 'Unauthorized' }, 401);
    const [catalog, editions] = await Promise.all([
      getLiveProducts({ limit: 5000 }),
      getLiveLimitedEditions(true),
    ]);
    return c.json({ products: catalog.products, editions });
  }

  if (subPath === 'limited-edition' && method === 'POST') {
    const admin = await actor();
    if (!admin?.isAdmin) return c.json({ error: 'Forbidden' }, 403);
    const b = (await c.req.json().catch(() => ({}))) as {
      productId: string;
      title?: string;
      tagline?: string;
      description?: string;
      coverImage?: string | null;
      designId?: string | null;
      startsAt?: string | null;
      endsAt?: string | null;
      enabled?: boolean;
      stockRows?: Array<{ variantId: string; size: string; capacity: number; price: number }>;
    };

    const prodRows = await sql`SELECT * FROM public."Product" WHERE id = ${b.productId} LIMIT 1`;
    if (!prodRows[0]) return c.json({ error: 'Product not found' }, 404);
    const prod = prodRows[0];

    const existing = await sql`
      SELECT * FROM public."LimitedEdition" WHERE "productId" = ${prod.id} LIMIT 1
    `;
    const editionId = existing[0]?.id ? String(existing[0].id) : `le_${Date.now().toString(36)}`;
    const startsAt = b.startsAt ? new Date(b.startsAt).toISOString() : null;
    const endsAt = b.endsAt ? new Date(b.endsAt).toISOString() : null;
    const title = (b.title || String(prod.name)).trim();
    const tagline = (b.tagline || String(prod.tagline || '')).trim();
    const description = (b.description || String(prod.description || '')).trim();
    const coverImage = b.coverImage || null;
    const designId = b.designId || null;
    const enabled = Boolean(b.enabled);

    if (existing[0]) {
      await sql`
        UPDATE public."LimitedEdition"
        SET enabled = ${enabled},
            "startsAt" = ${startsAt}::timestamptz,
            "endsAt" = ${endsAt}::timestamptz,
            title = ${title},
            tagline = ${tagline},
            description = ${description},
            "coverImage" = ${coverImage},
            "designId" = ${designId},
            "updatedAt" = NOW()
        WHERE id = ${editionId}
      `;
    } else {
      await sql`
        INSERT INTO public."LimitedEdition" (
          id, slug, "productId", enabled, "startsAt", "endsAt",
          title, tagline, description, "coverImage", "galleryImages", "designId", "createdAt", "updatedAt"
        ) VALUES (
          ${editionId}, ${String(prod.slug)}, ${String(prod.id)}, ${enabled},
          ${startsAt}::timestamptz, ${endsAt}::timestamptz,
          ${title}, ${tagline}, ${description}, ${coverImage}, ${[] as string[]}, ${designId}, NOW(), NOW()
        )
      `;
    }

    await sql`DELETE FROM public."LimitedEditionStock" WHERE "editionId" = ${editionId}`;
    if (Array.isArray(b.stockRows) && b.stockRows.length > 0) {
      for (const row of b.stockRows) {
        const stockId = `le_stk_${editionId}_${row.variantId}_${row.size || 'default'}`.replace(/[^a-zA-Z0-9_-]/g, '_');
        const cap = Math.max(0, Math.floor(Number(row.capacity || 0)));
        const price = Math.max(1, Math.round(Number(row.price || prod.basePrice || 1)));
        await sql`
          INSERT INTO public."LimitedEditionStock" (
            id, "editionId", "variantId", size, listed, capacity, available, price
          ) VALUES (
            ${stockId}, ${editionId}, ${row.variantId}, ${row.size || ''}, true, ${cap}, ${cap}, ${price}
          )
        `;
      }
    }

    // Mirror to PGlite
    try {
      const pglExisting = await db.select().from(limitedEditionsTable).where(eq(limitedEditionsTable.id, editionId)).limit(1);
      const pglPayload = {
        slug: String(prod.slug),
        productId: String(prod.id),
        enabled,
        startsAt: startsAt ? new Date(startsAt) : null,
        endsAt: endsAt ? new Date(endsAt) : null,
        title,
        tagline,
        description,
        coverImage,
        designId,
        updatedAt: new Date(),
      };
      if (pglExisting[0]) {
        await db.update(limitedEditionsTable).set(pglPayload).where(eq(limitedEditionsTable.id, editionId));
      } else {
        await db.insert(limitedEditionsTable).values({ id: editionId, ...pglPayload });
      }
      await db.delete(limitedEditionStockTable).where(eq(limitedEditionStockTable.editionId, editionId));
      if (Array.isArray(b.stockRows) && b.stockRows.length > 0) {
        await db.insert(limitedEditionStockTable).values(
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
    } catch {
      // Ignore PGlite mirror failures
    }

    invalidateCatalogCache();
    return c.json({ ok: true, editionId });
  }

  const leToggleMatch = subPath.match(/^limited-edition\/([^/]+)\/toggle$/);
  if (leToggleMatch && method === 'PATCH') {
    const admin = await actor();
    if (!admin?.isAdmin) return c.json({ error: 'Forbidden' }, 403);
    const id = decodeURIComponent(leToggleMatch[1]);
    const b = (await c.req.json().catch(() => ({}))) as { enabled?: boolean };
    if (b.enabled !== undefined) {
      await sql`
        UPDATE public."LimitedEdition" SET enabled = ${Boolean(b.enabled)}, "updatedAt" = NOW() WHERE id = ${id}
      `;
      await db
        .update(limitedEditionsTable)
        .set({ enabled: Boolean(b.enabled), updatedAt: new Date() })
        .where(eq(limitedEditionsTable.id, id))
        .catch(() => {});
    } else {
      const updatedLe = await sql`
        UPDATE public."LimitedEdition" SET enabled = NOT enabled, "updatedAt" = NOW() WHERE id = ${id}
        RETURNING enabled
      `;
      if (updatedLe[0]) {
        await db
          .update(limitedEditionsTable)
          .set({ enabled: Boolean(updatedLe[0].enabled), updatedAt: new Date() })
          .where(eq(limitedEditionsTable.id, id))
          .catch(() => {});
      }
    }
    invalidateCatalogCache();
    return c.json({ ok: true });
  }

  const leDelMatch = subPath.match(/^limited-edition\/([^/]+)$/);
  if (leDelMatch && method === 'DELETE') {
    const admin = await actor();
    if (!admin?.isAdmin) return c.json({ error: 'Forbidden' }, 403);
    const id = decodeURIComponent(leDelMatch[1]);
    await sql`DELETE FROM public."LimitedEditionStock" WHERE "editionId" = ${id}`.catch(() => {});
    await sql`DELETE FROM public."LimitedEdition" WHERE id = ${id}`;
    await db.delete(limitedEditionsTable).where(eq(limitedEditionsTable.id, id)).catch(() => {});
    invalidateCatalogCache();
    return c.json({ ok: true });
  }

  // 6. Magazine Templates Admin endpoints in Postgres (plus public GET /api/admin/magazine-templates)
  if (subPath === 'magazine-templates' && method === 'GET') {
    const idParam = c.req.query('id')?.trim();
    const magData = await getLiveMagazineTemplates();
    if (idParam) {
      const tpl = magData.templates.find(
        (t: any) => t.id === idParam || t.slug === idParam,
      );
      if (!tpl) return c.json({ success: false, error: 'Template not found' }, 404);
      return c.json({ success: true, template: tpl });
    }
    const list = magData.templates.map((t: any) => ({
      ...t,
      dimensionKey: t.dimensionKey || 'a4-portrait',
      styleTags: Array.isArray(t.styleTags) && t.styleTags.length > 0 ? t.styleTags : ['editorial'],
    }));
    return c.json(list);
  }

  if (subPath === 'magazines' && method === 'GET') {
    const staff = await actor();
    if (!staff?.isStaff) return c.json({ error: 'Unauthorized' }, 401);
    const magData = await getLiveMagazineTemplates();
    const pgProjects = await sql`SELECT * FROM public."SavedMagazine" ORDER BY "updatedAt" DESC`.catch(() => []);
    return c.json({
      ...magData,
      projects: pgProjects,
    });
  }

  if (subPath === 'magazine-templates' && method === 'POST') {
    const admin = await actor();
    if (!admin?.isAdmin) return c.json({ error: 'Forbidden' }, 403);
    const b = (await c.req.json().catch(() => ({}))) as Record<string, any>;
    if (!b.name || !Array.isArray(b.pages) || b.pages.length === 0) {
      return c.json({ success: false, error: 'Name and at least 1 page are required' }, 400);
    }

    await ensurePgMagazineTemplateTable(sql);
    const slugBase = String(b.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = `tpl_custom_${Date.now().toString(36)}`;
    const slug = `${slugBase}-${Date.now().toString(36)}`;
    const price = Math.round(Number(b.price || 499));
    const coverImage = typeof b.coverImage === 'string' ? b.coverImage : null;

    const [created] = await sql`
      INSERT INTO public."MagazineTemplate" (
        id, slug, name, category, description, "coverImage", badge, price, pages, "createdAt", "updatedAt"
      ) VALUES (
        ${id}, ${slug}, ${String(b.name)}, ${String(b.category || 'fashion')},
        ${String(b.description || '')}, ${coverImage}, ${String(b.badge || 'NEW')},
        ${price}, ${JSON.stringify(b.pages)}::jsonb, NOW(), NOW()
      )
      RETURNING *
    `;

    await db
      .insert(magazineTemplatesTable)
      .values({
        id,
        slug,
        name: String(b.name),
        category: String(b.category || 'fashion'),
        description: String(b.description || ''),
        coverImage,
        badge: String(b.badge || 'NEW'),
        price,
        pages: b.pages,
      })
      .onConflictDoNothing()
      .catch(() => {});

    invalidateCatalogCache();
    return c.json({ success: true, template: created }, 201);
  }

  // 7. Bulk order quote, messages & email retry in Postgres
  const bulkQuoteMatch = subPath.match(/^bulk-orders\/([^/]+)\/quote$/);
  if (bulkQuoteMatch && method === 'POST') {
    const staff = await actor();
    if (!staff?.isStaff) return c.json({ error: 'Unauthorized' }, 401);
    const id = decodeURIComponent(bulkQuoteMatch[1]);
    const b = (await c.req.json().catch(() => ({}))) as Record<string, any>;

    const reqRows = await sql`SELECT * FROM public."BulkOrderRequest" WHERE id = ${id} LIMIT 1`;
    if (!reqRows[0]) return c.json({ error: 'Bulk order request not found' }, 404);

    const existingQuotes = await sql`
      SELECT version FROM public."BulkOrderQuote" WHERE "requestId" = ${id} ORDER BY version DESC LIMIT 1
    `;
    const version = Number(existingQuotes[0]?.version || 0) + 1;

    const garmentPrice = Math.round(Number(b.garmentPrice || 0));
    const printingPrice = Math.round(Number(b.printingPrice || 0));
    const setupFee = Math.round(Number(b.setupFee || 0));
    const packagingFee = Math.round(Number(b.packagingFee || 0));
    const shippingFee = Math.round(Number(b.shippingFee || 0));
    const urgencyFee = Math.round(Number(b.urgencyFee || 0));
    const otherFees = Math.round(Number(b.otherFees || 0));
    const discount = Math.round(Number(b.discount || 0));
    const tax = Math.round(Number(b.tax || 0));
    const subtotal = garmentPrice + printingPrice + setupFee + packagingFee + shippingFee + urgencyFee + otherFees;
    const total = Math.max(0, subtotal - discount + tax);

    const quoteId = `bq_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const [quote] = await sql`
      INSERT INTO public."BulkOrderQuote" (
        id, "requestId", version, status, "garmentPrice", "printingPrice",
        "setupFee", "packagingFee", "shippingFee", "urgencyFee", "otherFees",
        subtotal, discount, tax, total, notes, "createdAt", "updatedAt"
      ) VALUES (
        ${quoteId}, ${id}, ${version}, 'sent', ${garmentPrice}, ${printingPrice},
        ${setupFee}, ${packagingFee}, ${shippingFee}, ${urgencyFee}, ${otherFees},
        ${subtotal}, ${discount}, ${tax}, ${total}, ${String(b.notes || '')}, NOW(), NOW()
      )
      RETURNING *
    `;

    await sql`UPDATE public."BulkOrderRequest" SET status = 'quote_sent', "updatedAt" = NOW() WHERE id = ${id}`;
    return c.json({ ok: true, quote }, 201);
  }

  const bulkMsgMatch = subPath.match(/^bulk-orders\/([^/]+)\/messages$/);
  if (bulkMsgMatch && method === 'POST') {
    const staff = await actor();
    if (!staff?.isStaff) return c.json({ error: 'Unauthorized' }, 401);
    const id = decodeURIComponent(bulkMsgMatch[1]);
    const b = (await c.req.json().catch(() => ({}))) as { message?: string };
    if (!b.message?.trim()) return c.json({ error: 'Message is required' }, 400);

    const msgId = `bm_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const [created] = await sql`
      INSERT INTO public."BulkOrderMessage" (id, "requestId", sender, "senderName", message, "createdAt")
      VALUES (${msgId}, ${id}, 'admin', ${staff.fullName || staff.email}, ${b.message.trim()}, NOW())
      RETURNING *
    `;
    return c.json({ ok: true, message: created }, 201);
  }

  const bulkRetryMatch = subPath.match(/^bulk-orders\/([^/]+)\/retry-email$/);
  if (bulkRetryMatch && method === 'POST') {
    const staff = await actor();
    if (!staff?.isStaff) return c.json({ error: 'Unauthorized' }, 401);
    const id = decodeURIComponent(bulkRetryMatch[1]);
    const rows = await sql`SELECT * FROM public."BulkOrderRequest" WHERE id = ${id} LIMIT 1`;
    if (!rows[0]) return c.json({ error: 'Bulk order request not found' }, 404);
    const req = rows[0];
    const reqCode = String(req.requestNumber || req.id);
    const res = await sendTransactionalEmail({
      type: 'bulk_customer',
      recipient: String(req.email),
      subject: `Bulk Order Update — Fregoro Studios #${reqCode}`,
      html: `<p>Hello ${escapeEmailHtml(String(req.contactName || 'Customer'))},</p><p>Your bulk order request <strong>#${escapeEmailHtml(reqCode)}</strong> is under active review. View status: <a href="${escapeEmailHtml(getEmailBaseUrl())}/bulk-orders/request?id=${encodeURIComponent(reqCode)}">Open Request</a></p>`,
      replyTo: getAdminContactEmail(),
    });
    return c.json({ ok: res.success, error: res.error });
  }

  const contactRetryMatch = subPath.match(/^contact\/([^/]+)\/retry-email$/);
  if (contactRetryMatch && method === 'POST') {
    const staff = await actor();
    if (!staff?.isStaff) return c.json({ error: 'Unauthorized' }, 401);
    const id = decodeURIComponent(contactRetryMatch[1]);
    const rows = await sql`SELECT * FROM public."ContactSubmission" WHERE id = ${id} LIMIT 1`;
    if (!rows[0]) return c.json({ error: 'Contact submission not found' }, 404);
    const sub = rows[0];
    const res = await sendTransactionalEmail({
      type: 'contact_customer',
      recipient: String(sub.email),
      subject: `We received your message — Fregoro Studios`,
      html: `<p>Hello ${escapeEmailHtml(String(sub.name))},</p><p>We received your enquiry regarding <strong>${escapeEmailHtml(String(sub.subject))}</strong> and will get back to you soon.</p>`,
      replyTo: getAdminContactEmail(),
    });
    await sql`
      UPDATE public."ContactSubmission"
      SET "emailStatus" = ${res.success ? 'sent' : 'failed'},
          "emailError" = ${res.error || null},
          "updatedAt" = NOW()
      WHERE id = ${id}
    `;
    return c.json({ ok: res.success, error: res.error });
  }

  await next();

  // Invalidate backend catalog cache immediately after any successful Admin mutation
  if (method !== 'GET' && c.res.status < 400) {
    invalidateCatalogCache();
  }
}
