import { Hono } from 'hono';
import {
  getLiveCategories,
  getLivePricesPayload,
  getLiveProductBySlugOrId,
  getLiveProducts,
} from '../services/catalog';

export const productsRouter = new Hono();

const PUBLIC_CATALOG_CACHE_CONTROL = 'public, max-age=60, stale-while-revalidate=300';

function setStorefrontCacheHeaders(c: { req: { query: (k: string) => string | undefined; header: (k: string) => string | undefined }; header: (k: string, v: string) => void }): void {
  const bypass = Boolean(c.req.query('_t') || c.req.header('authorization'));
  c.header(
    'Cache-Control',
    bypass ? 'no-store, max-age=0' : PUBLIC_CATALOG_CACHE_CONTROL,
  );
}

productsRouter.get('/categories', async (c) => {
  setStorefrontCacheHeaders(c);
  const categories = await getLiveCategories();
  return c.json({ ok: true, categories });
});

productsRouter.get('/products/prices', async (c) => {
  setStorefrontCacheHeaders(c);
  const idParam = c.req.query('id');
  const includeImages = c.req.query('includeImages') === '1';
  const payload = await getLivePricesPayload(idParam, includeImages);
  return c.json(payload);
});

productsRouter.get('/products', async (c) => {
  setStorefrontCacheHeaders(c);
  const category = c.req.query('category');
  const featuredParam = c.req.query('featured');
  const customizableParam = c.req.query('customizable');
  const q = c.req.query('q') || c.req.query('search');
  const idsParam = c.req.query('ids');
  const limitParam = Number(c.req.query('limit') || 0);

  const result = await getLiveProducts({
    category: category || undefined,
    featured: featuredParam === 'true' ? true : undefined,
    customizable: customizableParam === 'true' ? true : undefined,
    q: q || undefined,
    ids: idsParam ? idsParam.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
    limit: Number.isFinite(limitParam) && limitParam > 0 ? limitParam : undefined,
  });

  return c.json({
    ok: true,
    products: result.products,
    categories: result.categories,
    total: result.total,
  });
});

productsRouter.get('/products/:slug', async (c) => {
  setStorefrontCacheHeaders(c);
  const slug = c.req.param('slug');
  const found = await getLiveProductBySlugOrId(slug);
  if (!found) {
    return c.json({ ok: false, error: 'Product not found' }, 404);
  }
  return c.json({ ok: true, ...found });
});
