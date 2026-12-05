import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { desc, eq, or } from 'drizzle-orm';
import { db } from '../db';
import { bulkOrderRequests } from '../db/schema';
import { getUserFromRequest } from './auth';
import productsData from '../../../src/data/products.json';

const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;

export const bulkOrdersRouter = new Hono();

bulkOrdersRouter.get('/apparel-options', (c) => {
  const apparelProducts = (productsData as Array<Record<string, any>>).filter((p) =>
    ['tees', 'oversized-tees', 'hoodies', 'polos', 'sweatshirts', 'jerseys'].includes(
      String(p.categorySlug || ''),
    ),
  );

  const standardApparelTypes = [
    {
      id: 'oversized-t-shirt',
      name: 'Oversized T-Shirt',
      categorySlug: 'oversized-tees',
      description: '240 GSM heavyweight, drop-shoulder luxury streetwear fit. Boxy silhouette.',
      recommendedFabric: '240 GSM French Terry / Bio-Washed Cotton',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black', hex: '#121214' },
        { name: 'White', hex: '#F9F9F9' },
        { name: 'Charcoal', hex: '#2A2A2E' },
        { name: 'Navy Blue', hex: '#1B263B' },
        { name: 'Beige / Sand', hex: '#D7C4A5' },
        { name: 'Dusky Pink', hex: '#DDA7A5' },
        { name: 'Maroon', hex: '#6B1D2F' },
        { name: 'Forest Green', hex: '#1B4332' },
      ],
    },
    {
      id: 'regular-fit-t-shirt',
      name: 'Regular Fit Classic T-Shirt',
      categorySlug: 'tees',
      description: '180–200 GSM 100% combed cotton, pre-shrunk, soft-flow dyed fabric.',
      recommendedFabric: '180–200 GSM Combed Cotton',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black', hex: '#121214' },
        { name: 'White', hex: '#F9F9F9' },
        { name: 'Navy Blue', hex: '#1B263B' },
        { name: 'Charcoal Grey', hex: '#333333' },
        { name: 'Royal Blue', hex: '#0057FF' },
        { name: 'Red', hex: '#C1121F' },
        { name: 'Olive Green', hex: '#556B2F' },
        { name: 'Yellow', hex: '#FFB703' },
      ],
    },
    {
      id: 'heavyweight-hoodie',
      name: 'Heavyweight Pullover Hoodie',
      categorySlug: 'hoodies',
      description: '320–350 GSM premium 3-thread fleece, double-layered hood, ribbed cuffs.',
      recommendedFabric: '320 GSM 100% Cotton Fleece',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black', hex: '#121214' },
        { name: 'White', hex: '#F9F9F9' },
        { name: 'Heather Grey', hex: '#8E9196' },
        { name: 'Navy Blue', hex: '#1B263B' },
        { name: 'Mocha Brown', hex: '#4A3728' },
        { name: 'Emerald Green', hex: '#1B4332' },
      ],
    },
    {
      id: 'polo-t-shirt',
      name: 'Polo T-Shirt (Corporate & Event)',
      categorySlug: 'polos',
      description: '220 GSM honeycomb pique cotton, ribbed collar with tipping, formal & smart.',
      recommendedFabric: '220 GSM Matty Pique Cotton',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black', hex: '#121214' },
        { name: 'White', hex: '#F9F9F9' },
        { name: 'Navy Blue', hex: '#1B263B' },
        { name: 'Royal Blue', hex: '#0057FF' },
        { name: 'Burgundy', hex: '#5E1914' },
        { name: 'Anthracite Grey', hex: '#383838' },
      ],
    },
    {
      id: 'crewneck-sweatshirt',
      name: 'Crewneck Sweatshirt',
      categorySlug: 'sweatshirts',
      description: '280 GSM soft brushed fleece, rib knit collar & hem, timeless teamwear.',
      recommendedFabric: '280 GSM Brushed Cotton Fleece',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black', hex: '#121214' },
        { name: 'Off White', hex: '#F3EFE6' },
        { name: 'Navy Blue', hex: '#1B263B' },
        { name: 'Grey Melange', hex: '#A3A3A3' },
        { name: 'Sage Green', hex: '#879883' },
      ],
    },
    {
      id: 'sports-jersey',
      name: 'Custom Sports & Esports Jersey',
      categorySlug: 'jerseys',
      description: '160 GSM moisture-wicking quick-dry polyester, all-over dye sublimation.',
      recommendedFabric: '160 GSM Micro-Polyester Dry-Fit',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black / Red', hex: '#121214' },
        { name: 'Navy / Cyan', hex: '#0A2540' },
        { name: 'White / Gold', hex: '#FAFAFA' },
        { name: 'Full Custom Sublimation', hex: '#3B5EFF' },
      ],
    },
    {
      id: 'custom-apparel-other',
      name: 'Other / Custom Requirement',
      categorySlug: 'other',
      description: 'Custom cut & sew, jackets, aprons, caps, tote bags, or specialized merchandise.',
      recommendedFabric: 'Custom per specification',
      sizes: [...STANDARD_SIZES],
      colors: [{ name: 'Custom Color / Pantone', hex: '#777777' }],
    },
  ];

  const enriched = standardApparelTypes.map((item) => {
    const match = apparelProducts.find(
      (p) =>
        p.categorySlug === item.categorySlug ||
        String(p.name || '').toLowerCase().includes(item.name.toLowerCase().split(' ')[0]),
    );
    if (match && Array.isArray(match.variants) && match.variants.length > 0) {
      const colorMap = new Map<string, { name: string; hex: string }>();
      item.colors.forEach((col) => colorMap.set(col.name.toLowerCase(), col));
      match.variants.forEach((v: Record<string, any>) => {
        const colName = String(v.color || v.name || '');
        if (colName) {
          colorMap.set(colName.toLowerCase(), { name: colName, hex: String(v.colorHex || '#121214') });
        }
      });
      return { ...item, productId: match.id, colors: Array.from(colorMap.values()) };
    }
    return item;
  });

  return c.json({ success: true, apparelTypes: enriched });
});

bulkOrdersRouter.get('/', async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const user = await getUserFromRequest(c.req.header('authorization'));

  const requests = await db
    .select()
    .from(bulkOrderRequests)
    .where(
      user
        ? or(
            eq(bulkOrderRequests.userId, user.id),
            eq(bulkOrderRequests.sessionId, sessionId),
          )
        : eq(bulkOrderRequests.sessionId, sessionId),
    )
    .orderBy(desc(bulkOrderRequests.createdAt));

  return c.json({ ok: true, requests });
});

const bulkCreateSchema = z.object({
  contactName: z.string().trim().min(2),
  contactEmail: z.string().trim().email(),
  contactPhone: z.string().trim().min(10),
  organization: z.string().trim().default(''),
  eventType: z.string().trim().default('Corporate / Team'),
  notes: z.string().trim().default(''),
  items: z.array(z.record(z.unknown())).min(1),
  estimatedTotal: z.number().int().nonnegative().default(0),
});

bulkOrdersRouter.post('/', zValidator('json', bulkCreateSchema), async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const user = await getUserFromRequest(c.req.header('authorization'));
  const body = c.req.valid('json');

  const requestCode = `BLK-${new Date().getFullYear()}-${Math.random()
    .toString(36)
    .slice(2, 7)
    .toUpperCase()}`;

  const [created] = await db
    .insert(bulkOrderRequests)
    .values({
      requestCode,
      sessionId,
      userId: user?.id ?? null,
      ...body,
    })
    .returning();

  return c.json({ ok: true, request: created }, 201);
});

bulkOrdersRouter.get('/:code', async (c) => {
  const code = c.req.param('code');
  const found = await db
    .select()
    .from(bulkOrderRequests)
    .where(eq(bulkOrderRequests.requestCode, code))
    .limit(1);

  if (!found[0]) {
    return c.json({ ok: false, error: 'Bulk request not found.' }, 404);
  }
  return c.json({ ok: true, request: found[0] });
});
