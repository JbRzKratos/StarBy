import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { desc, eq, like, sql } from 'drizzle-orm';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '../db';
import {
  clothingCuratedPlacements,
  savedMagazines,
  savedWalls,
  uploadedAssets,
} from '../db/schema';
import { getUserFromRequest } from './auth';
import productsData from '../../../src/data/products.json';
import designManifestData from '../../../src/data/clothing-designs/design-manifest.json';
import initialPlacementsData from '../../../src/data/clothing-designs/custom-placements.json';
import { MAGAZINE_TEMPLATE_CATALOG } from '../../../src/data/magazineTemplates/catalog';

const R2_PUBLIC_URL = (
  process.env.PUBLIC_R2_PUBLIC_URL ||
  'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev'
).replace(/\/+$/, '');

const SUPERADMIN_EMAILS = new Set(
  (process.env.SUPERADMIN_EMAILS || 'gokul30sep@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);

const PLACEMENTS_FILE_PATH = path.resolve(
  process.cwd(),
  '..',
  'src',
  'data',
  'clothing-designs',
  'custom-placements.json',
);

interface SavedPlacementItem {
  u: number;
  v: number;
  uvWidth: number;
  uvHeight?: number;
  scale: number;
  rotation: number;
  regionId: 'front' | 'back';
  placementTarget?: string;
  scalePreset?: string;
  hidden?: boolean;
  removed?: boolean;
  opacity?: number;
  includedArtIds?: string[];
  savedAt?: string;
}

function isCoordinatePhysicallyInRegion(
  garment3dId: string,
  region: 'front' | 'back' | 'sleeve',
  u?: number,
  v?: number,
): boolean {
  if (u === undefined || v === undefined) return true;
  const g = (garment3dId || 'regular-t-shirt').toLowerCase();

  if (g.includes('oversized') || g.includes('acid')) {
    if (region === 'back') return u <= 0.5 && v <= 0.65;
    if (region === 'front') return u >= 0.5 && v >= 0.35;
    if (region === 'sleeve') return (u < 0.45 && v > 0.6) || (u > 0.55 && v < 0.4);
  } else if (g.includes('hoodie')) {
    if (region === 'back') return v >= 0.58 && u <= 0.45;
    if (region === 'front') return v <= 0.6 && u <= 0.45;
    if (region === 'sleeve') return u >= 0.38 && u <= 0.75;
  } else {
    if (region === 'back') return u >= 0.5 && v >= 0.35;
    if (region === 'front') return u <= 0.5 && v >= 0.35;
    if (region === 'sleeve') return v <= 0.38;
  }
  return true;
}

async function getMergedPlacements(designId?: string): Promise<Record<string, SavedPlacementItem>> {
  const base = initialPlacementsData as unknown as Record<string, SavedPlacementItem>;
  const filteredBase: Record<string, SavedPlacementItem> = {};
  const prefix = designId ? `${designId}__` : '';

  for (const [k, v] of Object.entries(base)) {
    if (!designId || k.startsWith(prefix)) {
      filteredBase[k] = v;
    }
  }

  try {
    const dbRows = designId
      ? await db
          .select()
          .from(clothingCuratedPlacements)
          .where(like(clothingCuratedPlacements.key, `${prefix}%`))
      : await db.select().from(clothingCuratedPlacements);

    for (const row of dbRows) {
      filteredBase[row.key] = row.data as unknown as SavedPlacementItem;
    }
  } catch (err) {
    console.warn('[studios] Failed reading clothing_curated_placements:', err);
  }

  return filteredBase;
}

export const studiosRouter = new Hono();

// ── File / Image / PDF Upload (Base64 / DataURL persisted in PGlite) ──────────

const uploadSchema = z.object({
  fileName: z.string().min(1),
  mimeType: z.string().default('image/png'),
  dataUrl: z.string().min(10),
});

studiosRouter.post('/uploads', zValidator('json', uploadSchema), async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const body = c.req.valid('json');
  const assetId = `asset_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const [created] = await db
    .insert(uploadedAssets)
    .values({
      assetId,
      sessionId,
      fileName: body.fileName,
      mimeType: body.mimeType,
      dataUrl: body.dataUrl,
    })
    .returning();

  return c.json(
    {
      ok: true,
      assetId: created.assetId,
      url: `/api/uploads/${created.assetId}`,
      dataUrl: created.dataUrl,
    },
    201,
  );
});

studiosRouter.get('/uploads/:assetId', async (c) => {
  const assetId = c.req.param('assetId');
  const found = await db
    .select()
    .from(uploadedAssets)
    .where(eq(uploadedAssets.assetId, assetId))
    .limit(1);

  if (!found[0]) {
    return c.json({ ok: false, error: 'Asset not found' }, 404);
  }

  return c.json({ ok: true, asset: found[0] });
});

// ── Clothing Designs, Curated Placements & R2 Preview Proxy ───────────────────

function withVersion(url: string | undefined, fallback: string): string {
  if (!url) return fallback;
  return url.includes('&v=') ? url : `${url}&v=v3`;
}

// 1. Saved Placements Read / Persist
studiosRouter.get('/clothing-designs/save-placement', async (c) => {
  const designId = c.req.query('designId')?.trim() || undefined;
  const placements = await getMergedPlacements(designId);
  c.header('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  return c.json({ success: true, placements });
});

studiosRouter.post('/clothing-designs/save-placement', async (c) => {
  const user = await getUserFromRequest(c.req.header('authorization'));
  const email = user?.email?.trim().toLowerCase();
  const isAuthorized = Boolean(email && SUPERADMIN_EMAILS.has(email));

  if (!isAuthorized) {
    return c.json(
      { error: 'Forbidden: Studio placement saving is restricted to authorized designers only' },
      403,
    );
  }

  const body = await c.req.json();
  const {
    designId,
    garmentId,
    placements,
    placement,
    target,
    artId: singleArtId,
    layers,
    removedArtIds,
    hiddenArtIds,
  } = body as Record<string, any>;

  if (!designId || !garmentId) {
    return c.json({ error: 'designId and garmentId are required' }, 400);
  }

  const garmentKey = String(garmentId || 'regular-t-shirt').toLowerCase();
  const all = await getMergedPlacements(designId);
  const updates: Record<string, SavedPlacementItem> = {};
  const now = new Date().toISOString();
  const activeArtIds = new Set<string>();

  const normalizePlacementItem = (item: Partial<SavedPlacementItem>): SavedPlacementItem => ({
    u: typeof item.u === 'number' ? parseFloat(item.u.toFixed(5)) : 0.25,
    v: typeof item.v === 'number' ? parseFloat(item.v.toFixed(5)) : 0.63,
    uvWidth: typeof item.uvWidth === 'number' ? parseFloat(item.uvWidth.toFixed(5)) : 0.26,
    scale: typeof item.scale === 'number' ? parseFloat(item.scale.toFixed(5)) : 0.74,
    rotation: Math.round(item.rotation || 0),
    regionId: item.regionId === 'back' ? 'back' : 'front',
    placementTarget: item.placementTarget,
    scalePreset: item.scalePreset,
    hidden: item.hidden ?? item.opacity === 0,
    removed: item.removed ?? false,
    opacity: typeof item.opacity === 'number' ? item.opacity : item.hidden ? 0 : 1.0,
    savedAt: now,
  });

  if (placements && typeof placements === 'object') {
    for (const [key, val] of Object.entries(placements)) {
      const normalizedItem = normalizePlacementItem(val as SavedPlacementItem);
      if (key.includes('__')) {
        updates[key] = normalizedItem;
      } else {
        updates[`${designId}__${garmentKey}__${key}`] = normalizedItem;
      }
    }
  }

  if (placement && typeof placement === 'object') {
    const normalizedItem = normalizePlacementItem(placement as SavedPlacementItem);
    const normalizedArtId = typeof singleArtId === 'string' ? singleArtId.toLowerCase() : undefined;
    const normalizedTarget = typeof target === 'string' ? target : normalizedItem.placementTarget;

    if (normalizedArtId) updates[`${designId}__${garmentKey}__${normalizedArtId}`] = normalizedItem;
    if (normalizedTarget) updates[`${designId}__${garmentKey}__${normalizedTarget}`] = normalizedItem;
    if (!normalizedItem.hidden && !normalizedItem.removed) {
      updates[`${designId}__${garmentKey}__${normalizedItem.regionId}`] = normalizedItem;
    }
  }

  if (Array.isArray(layers) && layers.length > 0) {
    layers.forEach((rawLayer: Record<string, unknown>) => {
      const layerPlacementTarget = typeof rawLayer.placementTarget === 'string' ? rawLayer.placementTarget : undefined;
      const layerRegionId = typeof rawLayer.regionId === 'string' ? rawLayer.regionId : undefined;
      const layerName = typeof rawLayer.name === 'string' ? rawLayer.name : '';
      const layerId = typeof rawLayer.id === 'string' ? rawLayer.id : '';

      const tgt =
        layerPlacementTarget ||
        (layerRegionId === 'back' || layerName.toLowerCase().includes('back')
          ? 'back-center'
          : layerName.toLowerCase().includes('sleeve')
          ? 'left-sleeve'
          : 'front-center');

      const artMatch = layerId.match(/art-\d+/i);
      const artId = artMatch ? artMatch[0].toLowerCase() : undefined;
      const isHidden = rawLayer.opacity === 0 || rawLayer.hidden === true;
      const isRemoved = rawLayer.removed === true;

      if (artId && !isHidden && !isRemoved) activeArtIds.add(artId);

      const placementItem: SavedPlacementItem = {
        u: typeof rawLayer.u === 'number' ? parseFloat(rawLayer.u.toFixed(5)) : 0.25,
        v: typeof rawLayer.v === 'number' ? parseFloat(rawLayer.v.toFixed(5)) : 0.63,
        uvWidth: typeof rawLayer.uvWidth === 'number' ? parseFloat(rawLayer.uvWidth.toFixed(5)) : 0.26,
        scale: typeof rawLayer.scale === 'number' ? parseFloat(rawLayer.scale.toFixed(5)) : 0.74,
        rotation: Math.round(typeof rawLayer.rotation === 'number' ? rawLayer.rotation : 0),
        regionId: layerRegionId === 'back' || tgt.includes('back') ? 'back' : 'front',
        placementTarget: tgt,
        scalePreset: typeof rawLayer.scalePreset === 'string' ? rawLayer.scalePreset : 'standard',
        hidden: isHidden,
        removed: isRemoved,
        opacity: typeof rawLayer.opacity === 'number' ? rawLayer.opacity : isHidden ? 0 : 1.0,
        savedAt: now,
      };

      if (artId) updates[`${designId}__${garmentKey}__${artId}`] = placementItem;
      if (!isHidden && !isRemoved) {
        updates[`${designId}__${garmentKey}__${tgt}`] = placementItem;
        updates[`${designId}__${garmentKey}__${placementItem.regionId}`] = placementItem;
      }
    });
  }

  const finalRemovedIds = new Set<string>();
  if (Array.isArray(removedArtIds)) {
    removedArtIds.forEach((id: string) => finalRemovedIds.add(id.toLowerCase()));
  }

  const manifestEntry = (designManifestData.designs as Array<Record<string, any>>).find(
    (d) => d.id === designId,
  );
  if (Array.isArray(layers) && manifestEntry?.artworks) {
    for (const a of manifestEntry.artworks) {
      const aId = String(a.id).toLowerCase();
      const isPresent = layers.some((l: Record<string, unknown>) => {
        const lId = typeof l.id === 'string' ? l.id : '';
        const lName = typeof l.name === 'string' ? l.name : '';
        const m = lId.match(/art-\d+/i);
        return (
          (m && m[0].toLowerCase() === aId) ||
          lId.toLowerCase().includes(aId) ||
          lName.toLowerCase().includes(String(a.name || '').toLowerCase())
        );
      });
      if (!isPresent) finalRemovedIds.add(aId);
    }
  }

  finalRemovedIds.forEach((aId) => {
    const artKey = `${designId}__${garmentKey}__${aId}`;
    const existingItem = all[artKey];
    updates[artKey] = {
      ...(existingItem || { u: 0.25, v: 0.63, uvWidth: 0.26, scale: 0.74, rotation: 0, regionId: 'front' }),
      removed: true,
      hidden: true,
      opacity: 0,
      savedAt: now,
    };
  });

  if (Array.isArray(hiddenArtIds)) {
    hiddenArtIds.forEach((id: string) => {
      const aId = id.toLowerCase();
      const artKey = `${designId}__${garmentKey}__${aId}`;
      const existingItem = updates[artKey] || all[artKey];
      updates[artKey] = {
        ...(existingItem || { u: 0.25, v: 0.63, uvWidth: 0.26, scale: 0.74, rotation: 0, regionId: 'front' }),
        hidden: true,
        removed: false,
        opacity: 0,
        savedAt: now,
      };
    });
  }

  const configKey = `${designId}__${garmentKey}__config`;
  const includedArtIds = new Set<string>();
  if (Array.isArray(layers)) {
    activeArtIds.forEach((id) => includedArtIds.add(id));
  } else {
    const prevCfg = all[configKey];
    if (Array.isArray(prevCfg?.includedArtIds)) {
      prevCfg.includedArtIds.forEach((id) => includedArtIds.add(id));
    }
    for (const [k, item] of Object.entries(updates)) {
      const suffix = k.startsWith(`${designId}__${garmentKey}__`)
        ? k.slice(`${designId}__${garmentKey}__`.length)
        : '';
      if (/^art-\d+$/i.test(suffix) && !item.hidden && !item.removed && (item.opacity ?? 1) > 0) {
        includedArtIds.add(suffix.toLowerCase());
      }
    }
  }
  finalRemovedIds.forEach((id) => includedArtIds.delete(id.toLowerCase()));
  if (Array.isArray(hiddenArtIds)) {
    hiddenArtIds.forEach((id: string) => includedArtIds.delete(id.toLowerCase()));
  }

  updates[configKey] = {
    u: 0,
    v: 0,
    uvWidth: 0,
    scale: 1,
    rotation: 0,
    regionId: 'front',
    includedArtIds: Array.from(includedArtIds),
    savedAt: now,
  };

  for (const [k, v] of Object.entries(updates)) {
    await db
      .insert(clothingCuratedPlacements)
      .values({ key: k, data: v as unknown as Record<string, unknown>, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: clothingCuratedPlacements.key,
        set: {
          data: sql`excluded.data`,
          updatedAt: new Date(),
        },
      });
  }

  try {
    if (fs.existsSync(PLACEMENTS_FILE_PATH)) {
      const mergedFile = { ...(initialPlacementsData as Record<string, unknown>), ...updates };
      fs.writeFileSync(PLACEMENTS_FILE_PATH, JSON.stringify(mergedFile, null, 2), 'utf8');
    }
  } catch {
    // Non-fatal in read-only environments
  }

  return c.json({
    success: true,
    savedKeys: Object.keys(updates),
    placements: updates,
  });
});

// 2. Preview Proxy with CORS headers for WebGL / 3D Canvas textures
studiosRouter.options('/clothing-designs/:id/preview', (c) => {
  return c.body(null, 204, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Max-Age': '86400',
  });
});

studiosRouter.get('/clothing-designs/:id/preview', async (c) => {
  const id = c.req.param('id');
  const artIdParam = c.req.query('artId');
  const typeParam = c.req.query('type') || 'thumbnail';

  if (typeParam === 'original' || c.req.query('download') === '1') {
    return c.text('Forbidden', 403);
  }

  const design = (designManifestData.designs as Array<Record<string, any>>).find((d) => d.id === id);
  if (!design) {
    return c.text('Design not found', 404);
  }

  let art = design.artworks?.find(
    (a: Record<string, any>) => String(a.id).toLowerCase() === artIdParam?.toLowerCase(),
  );
  if (!art && artIdParam) {
    const normId = artIdParam.toLowerCase().replace(/^art-?0*(\d+)$/, 'art-$1');
    art = design.artworks?.find(
      (a: Record<string, any>) =>
        String(a.id).toLowerCase().replace(/^art-?0*(\d+)$/, 'art-$1') === normId,
    );
  }
  if (!art && artIdParam) {
    const s = artIdParam.toLowerCase();
    art = design.artworks?.find(
      (a: Record<string, any>) =>
        a.suggestedPlacement?.toLowerCase() === s ||
        a.suggestedPlacement?.toLowerCase().includes(s) ||
        (s === 'front' && (a.fileName?.toLowerCase().includes('front') || a.name?.toLowerCase().includes('front'))) ||
        (s === 'back' && (a.fileName?.toLowerCase().includes('back') || a.name?.toLowerCase().includes('back'))) ||
        (s === 'sleeve' && (a.fileName?.toLowerCase().includes('sleeve') || a.name?.toLowerCase().includes('sleeve'))),
    );
  }
  if (!art) {
    art =
      design.artworks?.find((a: Record<string, any>) => a.id === design.defaultArtworkId) ||
      design.artworks?.[0];
  }

  const r2Key = art ? (typeParam === 'studio' ? art.previewObjectKey : art.thumbnailObjectKey) : null;
  if (!r2Key) {
    return c.text('Preview not available', 404);
  }

  const cdnUrl = `${R2_PUBLIC_URL}/${String(r2Key).replace(/^\/+/, '')}`;
  const cdnRes = await fetch(cdnUrl);
  if (!cdnRes.ok) {
    return c.text('Preview upstream unavailable', cdnRes.status === 404 ? 404 : 502);
  }

  const buf = await cdnRes.arrayBuffer();
  const contentType =
    cdnRes.headers.get('content-type') || (r2Key.endsWith('.png') ? 'image/png' : 'image/webp');

  return new Response(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': '*',
      Vary: 'Origin',
    },
  });
});

// 3. Curated Clothing Designs Catalog API (placement-aware)
studiosRouter.get('/clothing-designs', async (c) => {
  const requestedId = c.req.query('id')?.trim() || null;
  const page = Math.max(1, Math.floor(Number(c.req.query('page')) || 1));
  const limit = Math.min(100, Math.max(1, Math.floor(Number(c.req.query('limit')) || 36)));
  const theme = c.req.query('theme')?.toLowerCase() || null;
  const q = c.req.query('q')?.toLowerCase().trim() || null;
  const garmentParam = c.req.query('garment')?.toLowerCase() || null;
  const targetGarment = garmentParam || 'regular-t-shirt';

  let designs = (designManifestData.designs as Array<Record<string, any>>).slice();
  if (requestedId) {
    designs = designs.filter((d) => d.id === requestedId);
  }

  const dbMap = new Map<string, { id: string; name: string; basePrice: number }>();
  for (const p of productsData as Array<Record<string, any>>) {
    if (String(p.id || '').startsWith('design-')) {
      dbMap.set(p.id, { id: p.id, name: p.name, basePrice: p.basePrice });
    }
  }

  if (q) {
    const tokens = q.split(/\s+/).filter(Boolean);
    designs = designs.filter((d) => {
      const dbProd = dbMap.get(d.id);
      const fullSearch = `${d.name} ${dbProd?.name || ''} ${d.id} ${(d.tags || []).join(' ')}`.toLowerCase();
      return tokens.every((tok) => fullSearch.includes(tok));
    });
  }

  if (theme && theme !== 'all') {
    designs = designs.filter((d) => (d.tags || []).some((t: string) => t.toLowerCase() === theme));
  }

  if (garmentParam) {
    designs = designs.filter((d) =>
      (d.compatibleGarments || []).some((g: string) => g.toLowerCase() === targetGarment),
    );
  }

  const total = designs.length;
  const totalPages = Math.ceil(total / limit);
  const offset = (page - 1) * limit;
  const paginated = designs.slice(offset, offset + limit);
  const serverPlacements = await getMergedPlacements(requestedId || undefined);

  const sanitized = paginated.map((d) => {
    const dbProduct = dbMap.get(d.id);
    const livePrice =
      typeof dbProduct?.basePrice === 'number' && dbProduct.basePrice > 0
        ? dbProduct.basePrice
        : d.category === 'hoodies'
          ? 849
          : 639;
    const liveName = dbProduct?.name || d.name;

    const artworks = (d.artworks || []).map((a: Record<string, any>) => {
      const aId = String(a.id).toLowerCase();
      const artKey = `${d.id}__${targetGarment}__${aId}`;
      const targetKey = `${d.id}__${targetGarment}__${a.suggestedPlacement}`;
      const reqIsBack =
        String(a.suggestedPlacement).includes('back') ||
        String(a.suggestedPlacement).includes('collar');
      const reqIsSleeve = String(a.suggestedPlacement).includes('sleeve');

      const isRegionConsistent = (cand?: SavedPlacementItem | null): boolean => {
        if (!cand || typeof cand.u !== 'number' || typeof cand.v !== 'number') return false;
        const expectedRegion = reqIsBack ? 'back' : reqIsSleeve ? 'sleeve' : 'front';
        return isCoordinatePhysicallyInRegion(targetGarment, expectedRegion, cand.u, cand.v);
      };

      const isArtRegionConsistent = (cand?: SavedPlacementItem | null): boolean => {
        if (!cand || typeof cand.u !== 'number' || typeof cand.v !== 'number') return false;
        const candTarget = cand.placementTarget || '';
        const candRegion =
          cand.regionId === 'back' || candTarget.includes('back')
            ? 'back'
            : candTarget.includes('sleeve')
              ? 'sleeve'
              : 'front';
        return isCoordinatePhysicallyInRegion(targetGarment, candRegion, cand.u, cand.v);
      };

      const candArt = serverPlacements[artKey];
      const candTarget = serverPlacements[targetKey];
      const candFrontCenter = serverPlacements[`${d.id}__${targetGarment}__front-center`];
      const candRegion = serverPlacements[`${d.id}__${targetGarment}__${reqIsBack ? 'back' : 'front'}`];

      let savedPlacement: SavedPlacementItem | null = null;
      if (isArtRegionConsistent(candArt)) savedPlacement = candArt;
      else if (isRegionConsistent(candTarget)) savedPlacement = candTarget;
      else if (!reqIsBack && !reqIsSleeve && isRegionConsistent(candFrontCenter)) savedPlacement = candFrontCenter;
      else if (isRegionConsistent(candRegion)) savedPlacement = candRegion;
      else if (candArt && !candTarget) savedPlacement = candArt;
      else savedPlacement = candTarget || null;

      if (savedPlacement?.removed) savedPlacement = null;

      const isRemoved = savedPlacement?.removed === true;
      const isHidden = savedPlacement?.hidden === true || savedPlacement?.opacity === 0;

      return {
        id: a.id,
        name: a.name,
        fileName: a.fileName,
        suggestedPlacement:
          savedPlacement && isArtRegionConsistent(savedPlacement)
            ? savedPlacement.placementTarget || a.suggestedPlacement
            : a.suggestedPlacement,
        calibratedPlacement: savedPlacement || null,
        hidden: isHidden,
        removed: isRemoved,
        colorHint: a.colorHint,
        previewUrl: withVersion(a.previewUrl, `/api/clothing-designs/${d.id}/preview?artId=${a.id}&type=thumbnail`),
        studioPreviewUrl: withVersion(a.studioPreviewUrl, `/api/clothing-designs/${d.id}/preview?artId=${a.id}&type=studio`),
        cdnThumbnailUrl: a.thumbnailObjectKey
          ? `${R2_PUBLIC_URL}/${String(a.thumbnailObjectKey).replace(/^\/+/, '')}`
          : '',
      };
    });

    const defaultArtwork = artworks.find((a: Record<string, any>) => a.id === d.defaultArtworkId) || artworks[0] || null;

    return {
      id: d.id,
      name: liveName,
      basePrice: livePrice,
      price: livePrice,
      category: d.category,
      tags: d.tags,
      defaultSurface: d.defaultSurface,
      availableSurfaces: d.availableSurfaces,
      defaultArtworkId: d.defaultArtworkId,
      previewUrl: withVersion(d.previewUrl, `/api/clothing-designs/${d.id}/preview?type=thumbnail`),
      studioPreviewUrl: withVersion(d.studioPreviewUrl, `/api/clothing-designs/${d.id}/preview?type=studio`),
      cdnThumbnailUrl: defaultArtwork?.cdnThumbnailUrl || '',
      compatibleGarments: d.compatibleGarments,
      artworks,
    };
  });

  return c.json({ ok: true, page, limit, total, totalPages, designs: sanitized });
});

// ── Wall Studio Persistence & Upload ─────────────────────────────────────────

studiosRouter.get('/uploads/:assetId/raw', async (c) => {
  const assetId = c.req.param('assetId');
  const found = await db
    .select()
    .from(uploadedAssets)
    .where(eq(uploadedAssets.assetId, assetId))
    .limit(1);

  if (!found[0]) return c.text('Not found', 404);
  const dataUrl = found[0].dataUrl;
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return c.text('Invalid asset encoding', 400);
  const buf = Buffer.from(match[2], 'base64');
  return new Response(buf, {
    status: 200,
    headers: {
      'Content-Type': match[1] || found[0].mimeType || 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Access-Control-Allow-Origin': '*',
    },
  });
});

studiosRouter.post('/wall-studio/upload', async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const ct = c.req.header('content-type') || '';

  if (ct.includes('multipart/form-data')) {
    const fd = await c.req.formData();
    const file = fd.get('file');
    if (!(file instanceof Blob)) {
      return c.json({ success: false, error: 'Missing file' }, 400);
    }
    const buf = Buffer.from(await file.arrayBuffer());
    const mimeType = file.type || 'image/jpeg';
    const dataUrl = `data:${mimeType};base64,${buf.toString('base64')}`;
    const assetId = `wall_up_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const fileName = (file as File).name || 'wall-preview.jpg';

    await db.insert(uploadedAssets).values({
      assetId,
      sessionId,
      fileName,
      mimeType,
      dataUrl,
    });

    const origin = c.req.header('origin') || '';
    const publicUrl = origin
      ? `${origin}/api/uploads/${assetId}/raw`
      : `/api/uploads/${assetId}/raw`;

    return c.json({
      success: true,
      objectKey: assetId,
      publicUrl,
      pixelWidth: Number(fd.get('pixelWidth') || 0) || undefined,
      pixelHeight: Number(fd.get('pixelHeight') || 0) || undefined,
    });
  }

  // Fallback for JSON action: 'presign' -> client automatically falls through to FormData
  return c.json({ success: false, message: 'Use FormData direct upload' }, 200);
});

studiosRouter.get('/wall-studio/saved', async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const walls = await db
    .select()
    .from(savedWalls)
    .where(eq(savedWalls.sessionId, sessionId))
    .orderBy(desc(savedWalls.updatedAt));

  return c.json({ ok: true, success: true, walls });
});

const saveWallSchema = z.object({
  title: z.string().trim().default('My Wall Composition'),
  layoutId: z.string().min(1),
  slotsData: z.array(z.record(z.unknown())),
  previewImageUrl: z.string().default(''),
  totalPrice: z.number().int().nonnegative().default(0),
});

studiosRouter.post(
  '/wall-studio/saved',
  zValidator('json', saveWallSchema),
  async (c) => {
    const sessionId = c.req.header('x-cart-session') || 'guest-default';
    const body = c.req.valid('json');
    const shareId = `wall_${Math.random().toString(36).slice(2, 10)}`;

    const [created] = await db
      .insert(savedWalls)
      .values({
        shareId,
        sessionId,
        ...body,
      })
      .returning();

    const origin = c.req.header('origin') || 'http://localhost:4321';
    return c.json(
      {
        ok: true,
        success: true,
        shareCode: created.shareId,
        shareUrl: `${origin}/wall-studio/share?id=${created.shareId}`,
        wall: created,
      },
      201,
    );
  },
);

studiosRouter.get('/wall-studio/saved/:shareId', async (c) => {
  const shareId = c.req.param('shareId');
  const found = await db
    .select()
    .from(savedWalls)
    .where(eq(savedWalls.shareId, shareId))
    .limit(1);

  if (!found[0]) {
    return c.json({ ok: false, error: 'Saved wall not found' }, 404);
  }
  return c.json({ ok: true, wall: found[0] });
});

// ── Magazine Studio Persistence ───────────────────────────────────────────────

studiosRouter.get('/magazine/projects', async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const projects = await db
    .select()
    .from(savedMagazines)
    .where(eq(savedMagazines.sessionId, sessionId))
    .orderBy(desc(savedMagazines.updatedAt));

  return c.json({ ok: true, projects });
});

const saveMagazineSchema = z.object({
  magazineId: z.string().optional(),
  templateId: z.string().min(1),
  title: z.string().trim().default('Untitled Publication'),
  pagesData: z.array(z.record(z.unknown())),
  specData: z.record(z.unknown()).default({}),
  thumbnailUrl: z.string().default(''),
  pdfUrl: z.string().default(''),
});

studiosRouter.post(
  '/magazine/projects',
  zValidator('json', saveMagazineSchema),
  async (c) => {
    const sessionId = c.req.header('x-cart-session') || 'guest-default';
    const body = c.req.valid('json');
    const magazineId =
      body.magazineId || `mag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const existing = await db
      .select()
      .from(savedMagazines)
      .where(eq(savedMagazines.magazineId, magazineId))
      .limit(1);

    if (existing[0]) {
      const [updated] = await db
        .update(savedMagazines)
        .set({
          title: body.title,
          pagesData: body.pagesData,
          specData: body.specData,
          thumbnailUrl: body.thumbnailUrl,
          pdfUrl: body.pdfUrl,
          updatedAt: new Date(),
        })
        .where(eq(savedMagazines.magazineId, magazineId))
        .returning();
      return c.json({ ok: true, project: updated });
    }

    const [created] = await db
      .insert(savedMagazines)
      .values({
        magazineId,
        sessionId,
        templateId: body.templateId,
        title: body.title,
        pagesData: body.pagesData,
        specData: body.specData,
        thumbnailUrl: body.thumbnailUrl,
        pdfUrl: body.pdfUrl,
      })
      .returning();

    return c.json({ ok: true, project: created }, 201);
  },
);

studiosRouter.get('/magazine/projects/:id', async (c) => {
  const id = c.req.param('id');
  const found = await db
    .select()
    .from(savedMagazines)
    .where(eq(savedMagazines.magazineId, id))
    .limit(1);

  if (!found[0]) {
    return c.json({ ok: false, error: 'Magazine project not found' }, 404);
  }
  return c.json({ ok: true, project: found[0] });
});

studiosRouter.delete('/magazine/projects/:id', async (c) => {
  const id = c.req.param('id');
  await db.delete(savedMagazines).where(eq(savedMagazines.magazineId, id));
  return c.json({ ok: true });
});

// ─── Wall Studio R2 image proxy (matches main /api/wall-studio/image) ───────
studiosRouter.get('/wall-studio/image', async (c) => {
  const source = c.req.query('src');
  if (!source) return c.text('Missing image', 400);
  try {
    const url = new URL(source);
    const allowedOrigins = new Set([
      'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev',
      new URL(R2_PUBLIC_URL).origin,
    ]);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !allowedOrigins.has(url.origin)
    ) {
      return c.text('Unsupported image source', 400);
    }
    const response = await fetch(url.toString(), { signal: AbortSignal.timeout(15000) });
    const contentType = response.headers.get('content-type')?.split(';')[0] || '';
    if (
      !response.ok ||
      !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(contentType)
    ) {
      return c.text('Image unavailable', 502);
    }
    const buf = await response.arrayBuffer();
    if (buf.byteLength > 16 * 1024 * 1024) {
      return c.text('Image too large', 413);
    }
    return c.body(buf, 200, {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=604800',
      'X-Content-Type-Options': 'nosniff',
    });
  } catch {
    return c.text('Image unavailable', 502);
  }
});

// ─── Designer auth status check for 3D Studio ───────────────────────────────
studiosRouter.get('/clothing-designs/designer-auth', async (c) => {
  const user = await getUserFromRequest(c.req.header('authorization'));
  const email = user?.email?.toLowerCase() || null;
  const authorized = Boolean(email && SUPERADMIN_EMAILS.has(email));
  return c.json({ authenticated: authorized, authorized, email: user?.email ?? null });
});

// ─── Magazine Templates catalog ─────────────────────────────────────────────
studiosRouter.get('/admin/magazine-templates', (c) => {
  const magProducts = (productsData as Array<Record<string, any>>).filter(
    (p) => p.categorySlug === 'magazine',
  );
  const productMap = new Map<string, Record<string, any>>();
  for (const p of magProducts) {
    productMap.set(String(p.id), p);
    if (p.slug) productMap.set(String(p.slug), p);
  }
  const templates = MAGAZINE_TEMPLATE_CATALOG.map((tpl) => {
    const match = productMap.get(tpl.id) || productMap.get(tpl.slug);
    return {
      ...tpl,
      name: match?.name || tpl.name,
      price: typeof match?.basePrice === 'number' ? match.basePrice : tpl.id === 'tpl_fashion_1' ? 1 : 499,
      description: match?.description || tpl.description,
    };
  });
  return c.json(templates, 200, {
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
  });
});
