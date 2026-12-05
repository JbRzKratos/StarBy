import { Hono } from 'hono';
import { db } from '../db';
import { categories as categoriesTable, products as productsTable, productVariants, wallLayouts } from '../db/schema';
import categoriesData from '../../../src/data/categories.json';
import productsData from '../../../src/data/products.json';
import wallLayoutsData from '../../../src/data/wall-studio/layouts.json';
import prebuiltWallsData from '../../../src/data/wall-studio/prebuilt.json';
import {
  GARMENT_PRICING,
  PLAIN_PRODUCT_TO_GARMENT,
} from '../../../src/lib/garment-pricing';

export const productsRouter = new Hono();

productsRouter.get('/categories', async (c) => {
  const dbCats = await db.select().from(categoriesTable);
  return c.json({ categories: dbCats.length > 0 ? dbCats : categoriesData });
});

productsRouter.get('/products/prices', async (c) => {
  const [dbProds, dbVariants, dbLayouts] = await Promise.all([
    db.select().from(productsTable),
    db.select().from(productVariants),
    db.select().from(wallLayouts),
  ]);

  const activeProducts =
    dbProds.length > 0
      ? dbProds.map((p) => ({
          ...p,
          variants: dbVariants.filter((v) => v.productId === p.id),
        }))
      : (productsData as Array<Record<string, any>>);

  const productPriceMap: Record<string, number> = {};
  const productNameMap: Record<string, string> = {};
  const productSizePricesMap: Record<string, Record<string, number>> = {};
  const variantPriceMap: Record<string, { price: number; inStock: boolean }> = {};

  for (const p of activeProducts as Array<Record<string, any>>) {
    productPriceMap[p.id] = p.basePrice;
    if (p.slug) productPriceMap[p.slug] = p.basePrice;
    if (p.name) {
      productNameMap[p.id] = p.name;
      if (p.slug) productNameMap[p.slug] = p.name;
    }
    if (p.sizePrices && typeof p.sizePrices === 'object') {
      productSizePricesMap[p.id] = p.sizePrices;
      if (p.slug) productSizePricesMap[p.slug] = p.sizePrices;
    }
    for (const v of p.variants || []) {
      variantPriceMap[v.id] = { price: v.price, inStock: v.inStock !== false };
    }
  }

  const activeLayouts = dbLayouts.length > 0 ? dbLayouts : (wallLayoutsData as Array<Record<string, any>>);
  const wallLayoutPriceMap: Record<string, number> = {};
  for (const wl of activeLayouts as Array<Record<string, any>>) {
    const bp = wl.basePrice ?? 1299;
    wallLayoutPriceMap[wl.id] = bp;
    if (wl.slug) wallLayoutPriceMap[wl.slug] = bp;
    productPriceMap[`wall_${wl.slug || wl.id}`] = bp;
    productPriceMap[`wall_${wl.id}`] = bp;
    productPriceMap[`wall-layout-${wl.slug || wl.id}`] = bp;
    if (wl.name) {
      productNameMap[`wall_${wl.slug || wl.id}`] = wl.name;
      productNameMap[`wall_${wl.id}`] = wl.name;
    }
  }

  const prebuiltPriceMap: Record<string, number> = {};
  for (const pw of prebuiltWallsData as Array<Record<string, any>>) {
    const bp = pw.basePrice ?? 1499;
    prebuiltPriceMap[pw.id] = bp;
    if (pw.slug) prebuiltPriceMap[pw.slug] = bp;
    productPriceMap[`prebuilt_${pw.slug || pw.id}`] = bp;
    productPriceMap[`prebuilt_${pw.id}`] = bp;
    productPriceMap[`prebuilt-wall-${pw.slug || pw.id}`] = bp;
    if (pw.title) {
      productNameMap[`prebuilt_${pw.slug || pw.id}`] = pw.title;
      productNameMap[`prebuilt_${pw.id}`] = pw.title;
    }
  }

  const garments: Record<string, { basePrice: number; sizePrices: Record<string, number> }> = {};
  for (const [id, entry] of Object.entries(GARMENT_PRICING)) {
    garments[id] = { basePrice: entry.basePrice, sizePrices: entry.sizePrices };
  }
  for (const p of activeProducts as Array<Record<string, any>>) {
    const garmentId = PLAIN_PRODUCT_TO_GARMENT[p.id] || PLAIN_PRODUCT_TO_GARMENT[p.slug];
    if (!garmentId) continue;
    garments[garmentId] = {
      basePrice: p.basePrice > 0 ? p.basePrice : garments[garmentId]?.basePrice ?? 639,
      sizePrices:
        p.sizePrices && typeof p.sizePrices === 'object'
          ? { ...garments[garmentId]?.sizePrices, ...p.sizePrices }
          : garments[garmentId]?.sizePrices ?? {},
    };
  }

  return c.json({
    success: true,
    timestamp: Date.now(),
    products: productPriceMap,
    names: productNameMap,
    sizePrices: productSizePricesMap,
    variants: variantPriceMap,
    wallLayouts: wallLayoutPriceMap,
    prebuiltWalls: prebuiltPriceMap,
    garments,
  });
});

productsRouter.get('/products', (c) => {
  const category = c.req.query('category')?.toLowerCase().trim();
  const featured = c.req.query('featured');
  const q = c.req.query('q')?.toLowerCase().trim();
  const idsParam = c.req.query('ids')?.trim();
  const limit = Number(c.req.query('limit') || 0);

  let items = productsData as Array<Record<string, unknown>>;

  if (idsParam) {
    const idSet = new Set(
      idsParam
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    );
    items = items.filter((p) => idSet.has(String(p.id || '')));
  }

  if (category && category !== 'all') {
    items = items.filter(
      (p) => String(p.categorySlug || '').toLowerCase() === category,
    );
  }

  if (featured === 'true') {
    items = items.filter((p) => Boolean(p.featured));
  }

  if (q) {
    items = items.filter(
      (p) =>
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.tagline || '').toLowerCase().includes(q) ||
        String(p.categorySlug || '').toLowerCase().includes(q),
    );
  }

  if (limit > 0) {
    items = items.slice(0, limit);
  }

  return c.json({
    success: true,
    ok: true,
    products: items,
    total: items.length,
  });
});

productsRouter.get('/products/:slug', (c) => {
  const slug = c.req.param('slug');
  const product = (productsData as Array<Record<string, unknown>>).find(
    (p) => p.slug === slug || p.id === slug,
  );

  if (!product) {
    return c.json({ error: 'Product not found' }, 404);
  }

  return c.json({ product });
});
