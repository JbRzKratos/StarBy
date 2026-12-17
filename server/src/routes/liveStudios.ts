import { Hono } from 'hono';
import prebuiltData from '../../../src/data/wall-studio/prebuilt.json';
import { appConfig } from '../config/env';
import {
  getLiveMagazineTemplates,
  getLiveProducts,
  getLiveWallLayouts,
  validateCouponFromDb,
} from '../services/catalog';

export const liveStudiosRouter = new Hono();

async function getLivePrebuiltWalls() {
  const { products } = await getLiveProducts({ category: 'wall-studio', limit: 500 });
  const prodByKey = new Map<string, (typeof products)[number]>();
  for (const p of products) {
    prodByKey.set(p.id, p);
    prodByKey.set(p.slug, p);
  }

  return (prebuiltData as Array<Record<string, any>>).map((w) => {
    const cleanSlug = String(w.slug || w.id).replace(/^prebuilt-wall-/, '').replace(/^prebuilt_/, '');
    const prod =
      prodByKey.get(`prebuilt_${cleanSlug}`) ||
      prodByKey.get(`prebuilt-wall-${cleanSlug}`) ||
      prodByKey.get(String(w.id));
    return {
      ...w,
      title: prod?.name || w.title,
      tagline: prod?.tagline || w.tagline,
      description: prod?.description || w.description,
      basePrice: prod && prod.basePrice > 0 ? prod.basePrice : w.basePrice,
    };
  });
}

liveStudiosRouter.get('/wall-studio/layouts', async (c) => {
  c.header('Cache-Control', 'no-store, max-age=0');
  const layouts = await getLiveWallLayouts(true);
  return c.json({ success: true, layouts });
});

liveStudiosRouter.get('/wall-studio/layouts/:slug', async (c) => {
  c.header('Cache-Control', 'no-store, max-age=0');
  const slug = c.req.param('slug').trim().toLowerCase();
  const layouts = await getLiveWallLayouts(true);
  const found = layouts.find(
    (l) =>
      l.slug.toLowerCase() === slug ||
      l.id.toLowerCase() === slug ||
      `wall-layout-${l.slug.toLowerCase()}` === slug ||
      `wall_${l.id.toLowerCase()}` === slug,
  );
  if (!found) {
    return c.json({ success: false, error: 'Layout not found' }, 404);
  }
  return c.json({ success: true, layout: found });
});

liveStudiosRouter.get('/wall-studio/prebuilt', async (c) => {
  c.header('Cache-Control', 'no-store, max-age=0');
  const walls = await getLivePrebuiltWalls();
  return c.json({ success: true, walls });
});

liveStudiosRouter.get('/wall-studio/prebuilt/:slug', async (c) => {
  c.header('Cache-Control', 'no-store, max-age=0');
  const slug = c.req.param('slug').trim().toLowerCase().replace(/^prebuilt-wall-/, '').replace(/^prebuilt_/, '');
  const walls = await getLivePrebuiltWalls();
  const found = walls.find(
    (w: any) =>
      String(w.slug || '').toLowerCase() === slug ||
      String(w.id || '').toLowerCase() === slug,
  );
  if (!found) {
    return c.json({ success: false, error: 'Prebuilt wall not found' }, 404);
  }
  return c.json({ success: true, wall: found });
});

liveStudiosRouter.get('/wall-studio/image', async (c) => {
  const src = (c.req.query('src') || '').trim();
  let parsed: URL;
  try {
    parsed = new URL(src);
  } catch {
    return c.text('Invalid src parameter', 400);
  }

  const allowedHosts = new Set<string>([
    'fregorostudios.com',
    'www.fregorostudios.com',
  ]);
  for (const raw of [appConfig.siteUrl, appConfig.r2.publicUrl]) {
    try {
      if (raw) allowedHosts.add(new URL(raw).hostname.toLowerCase());
    } catch {}
  }

  const host = parsed.hostname.toLowerCase();
  const isAllowed =
    allowedHosts.has(host) ||
    host.endsWith('.r2.dev') ||
    host.endsWith('.fregorostudios.pages.dev');
  if (!isAllowed) {
    return c.text('Forbidden origin', 403);
  }

  const upstream = await fetch(parsed.toString());
  if (!upstream.ok) {
    return c.text(upstream.statusText || 'Upstream error', upstream.status as 404);
  }

  const buf = await upstream.arrayBuffer();
  return new Response(buf, {
    status: 200,
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') || 'image/webp',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=86400',
    },
  });
});

liveStudiosRouter.post('/coupons/validate', async (c) => {
  c.header('Cache-Control', 'no-store, max-age=0');
  const b = (await c.req.json().catch(() => ({}))) as { code?: string; subtotal?: number };
  const result = await validateCouponFromDb(b.code, Number(b.subtotal || 0));
  return c.json(result);
});

liveStudiosRouter.get('/admin/magazine-templates', async (c) => {
  c.header('Cache-Control', 'no-store, max-age=0');
  const idParam = c.req.query('id')?.trim();
  const magData = await getLiveMagazineTemplates();
  if (idParam) {
    const tpl =
      magData.templates.find((t: any) => t.id === idParam || t.slug === idParam) ||
      (idParam === 'tpl-vogue-editorial' ? magData.templates[0] : undefined);
    if (!tpl) return c.json({ success: false, error: 'Template not found' }, 404);
    return c.json({ success: true, template: tpl });
  }
  const list = magData.templates.map((t: any) => ({
    ...t,
    dimensionKey: t.dimensionKey || 'a4-portrait',
    styleTags: Array.isArray(t.styleTags) && t.styleTags.length > 0 ? t.styleTags : ['editorial'],
  }));
  return c.json(list);
});
