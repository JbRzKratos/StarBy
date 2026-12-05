import { Hono } from 'hono';
import { desc, eq } from 'drizzle-orm';
import { db } from '../db';
import { limitedEditions, limitedEditionStock, products, productVariants } from '../db/schema';

export const limitedEditionRouter = new Hono();

const R2_PUBLIC_URL = (
  process.env.PUBLIC_R2_PUBLIC_URL ||
  'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev'
).replace(/\/+$/, '');

function computeEditionState(edition: { enabled: boolean; startsAt: Date | null; endsAt: Date | null }) {
  if (!edition.enabled) return 'ended' as const;
  const now = Date.now();
  if (edition.startsAt && edition.startsAt.getTime() > now) return 'scheduled' as const;
  if (edition.endsAt && edition.endsAt.getTime() <= now) return 'ended' as const;
  return 'live' as const;
}

const DEFAULT_FEATURED_EDITION = {
  slug: 'founder-archive-01',
  name: 'Founder Archive Drop 01',
  tagline: 'Numbered 280 GSM Heavyweight French Terry Capsule · Strictly Limited Run',
  image: `${R2_PUBLIC_URL}/plain-mockups/Oversized-French-Terry-240GSM/Black/Plain_Oversized-French-Terry-240GSM_Black_01_Model-Front.jpg`,
  startsAt: null,
  endsAt: null,
  state: 'live' as const,
};

limitedEditionRouter.get('/featured', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rows = await db.select().from(limitedEditions).orderBy(desc(limitedEditions.createdAt)).limit(1);

  if (rows[0]) {
    const ed = rows[0];
    const [prod, stockRows] = await Promise.all([
      db.select().from(products).where(eq(products.id, ed.productId)).limit(1),
      db.select().from(limitedEditionStock).where(eq(limitedEditionStock.editionId, ed.id)),
    ]);
    let cover = ed.coverImage || ed.galleryImages?.[0] || '';
    if (!cover && stockRows[0]) {
      const vRows = await db
        .select()
        .from(productVariants)
        .where(eq(productVariants.id, stockRows[0].variantId))
        .limit(1);
      cover = vRows[0]?.images?.[0] || '';
    }

    return c.json({
      slug: ed.slug,
      name: ed.title || prod[0]?.name || ed.slug,
      tagline: ed.tagline || prod[0]?.tagline || '',
      image: cover,
      startsAt: ed.startsAt ? ed.startsAt.toISOString() : null,
      endsAt: ed.endsAt ? ed.endsAt.toISOString() : null,
      state: computeEditionState(ed),
    });
  }

  return c.json(DEFAULT_FEATURED_EDITION);
});

limitedEditionRouter.get('/:slug', async (c) => {
  c.header('Cache-Control', 'no-store');
  const slug = c.req.param('slug');
  const rows = await db.select().from(limitedEditions).where(eq(limitedEditions.slug, slug)).limit(1);

  if (!rows[0]) {
    if (slug === DEFAULT_FEATURED_EDITION.slug) {
      return c.json({ ok: true, edition: DEFAULT_FEATURED_EDITION });
    }
    return c.json({ ok: false, error: 'Edition not found' }, 404);
  }

  const ed = rows[0];
  const [prod, stockRows, variants] = await Promise.all([
    db.select().from(products).where(eq(products.id, ed.productId)).limit(1),
    db.select().from(limitedEditionStock).where(eq(limitedEditionStock.editionId, ed.id)),
    db.select().from(productVariants).where(eq(productVariants.productId, ed.productId)),
  ]);

  const varMap = new Map(variants.map((v) => [v.id, v]));
  return c.json({
    ok: true,
    edition: {
      ...ed,
      state: computeEditionState(ed),
      startsAt: ed.startsAt ? ed.startsAt.toISOString() : null,
      endsAt: ed.endsAt ? ed.endsAt.toISOString() : null,
      product: prod[0] || null,
      stock: stockRows
        .filter((s) => s.listed)
        .map((s) => ({
          ...s,
          variant: varMap.get(s.variantId) || null,
        })),
    },
  });
});
