import { Hono } from 'hono';
import {
  getLiveLimitedEditionBySlug,
  getLiveLimitedEditions,
} from '../services/catalog';

export const limitedEditionRouter = new Hono();

function computeEditionState(ed: Record<string, any>): 'paused' | 'scheduled' | 'ended' | 'live' {
  if (!ed.enabled) return 'paused';
  const now = Date.now();
  if (ed.startsAt && new Date(ed.startsAt).getTime() > now) return 'scheduled';
  if (ed.endsAt && new Date(ed.endsAt).getTime() < now) return 'ended';
  return 'live';
}

function serializeEdition(ed: Record<string, any>) {
  const firstImg = ed.product?.variants?.[0]?.images?.[0] || '';
  return {
    id: ed.id,
    slug: ed.slug,
    productId: ed.productId,
    name: ed.title || ed.product?.name || ed.slug,
    title: ed.title || ed.product?.name || ed.slug,
    tagline: ed.tagline ?? ed.product?.tagline ?? '',
    description: ed.description ?? ed.product?.description ?? '',
    image: ed.coverImage || firstImg,
    coverImage: ed.coverImage || firstImg,
    galleryImages: Array.isArray(ed.galleryImages) ? ed.galleryImages : [],
    designId: ed.designId || null,
    enabled: Boolean(ed.enabled),
    startsAt: ed.startsAt || null,
    endsAt: ed.endsAt || null,
    state: computeEditionState(ed),
    product: ed.product || null,
    stock: Array.isArray(ed.stock) ? ed.stock : [],
  };
}

limitedEditionRouter.get('/featured', async (c) => {
  const bypass = Boolean(c.req.query('_t') || c.req.header('authorization'));
  c.header(
    'Cache-Control',
    bypass ? 'no-store, max-age=0' : 'public, max-age=30, stale-while-revalidate=120',
  );
  const active = await getLiveLimitedEditions(false);
  const top = active[0];
  if (!top) {
    return c.json({ ok: true, edition: null });
  }
  return c.json({ ok: true, edition: serializeEdition(top) });
});

limitedEditionRouter.get('/:slug', async (c) => {
  const bypass = Boolean(c.req.query('_t') || c.req.header('authorization'));
  c.header(
    'Cache-Control',
    bypass ? 'no-store, max-age=0' : 'public, max-age=30, stale-while-revalidate=120',
  );
  const slug = c.req.param('slug');
  const found = await getLiveLimitedEditionBySlug(slug);
  if (!found) {
    return c.json({ ok: false, error: 'Limited edition not found' }, 404);
  }
  return c.json({ ok: true, edition: serializeEdition(found) });
});
