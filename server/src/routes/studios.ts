import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { desc, eq, like, sql } from 'drizzle-orm';
import fs from 'node:fs';
import path from 'node:path';
import { db, getPostgresSql, resetPostgresSql } from '../db';
import {
  clothingCuratedPlacements,
  magazineTemplates,
  savedMagazines,
  savedWalls,
  uploadedAssets,
  wallLayouts,
} from '../db/schema';
import { getUserFromRequest, isSuperAdminEmail } from './auth';
import productsData from '../../../src/data/products.json';
import designManifestData from '../../../src/data/clothing-designs/design-manifest.json';
import initialPlacementsData from '../../../src/data/clothing-designs/custom-placements.json';
import { MAGAZINE_TEMPLATE_CATALOG } from '../../../src/data/magazineTemplates/catalog';
import { FREGORO_LAYOUTS, getLayoutById } from '../../../src/lib/wall-studio/layouts-data';
import { FREGORO_ARTWORKS } from '../../../src/lib/wall-studio/artworks-data';
import { FREGORO_THEMES } from '../../../src/lib/wall-studio/themes-data';
import { FREGORO_PREBUILT_WALLS, getPrebuiltWallBySlug } from '../../../src/lib/wall-studio/prebuilt-walls-data';
import { verifyWallPriceServer } from '../../../src/lib/wall-studio/pricing';
import { getSlotRecommendations } from '../../../src/lib/wall-studio/recommendations';
import {
  generatePresignedUploadUrl,
  getR2PublicUrl,
  isR2Configured,
  uploadWithLocalFallback,
} from '../services/r2';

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

const PLACEMENTS_CACHE_TTL_MS = 120_000;
const DESIGNS_CACHE_TTL_MS = 120_000;

let placementsVersion = 0;
const placementsCache = new Map<string, { expiresAt: number; data: Record<string, SavedPlacementItem> }>();
const inflightPlacements = new Map<string, Promise<Record<string, SavedPlacementItem>>>();
const designsResponseCache = new Map<string, { expiresAt: number; payload: Record<string, unknown> }>();

export function invalidatePlacementsCache(): void {
  placementsVersion += 1;
  placementsCache.clear();
  inflightPlacements.clear();
  designsResponseCache.clear();
}

async function getMergedPlacements(
  designId?: string,
  options?: { bypassCache?: boolean },
): Promise<Record<string, SavedPlacementItem>> {
  const cacheKey = designId || '__all__';
  const now = Date.now();
  if (!options?.bypassCache) {
    const cached = placementsCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.data;
    }
    const inflight = inflightPlacements.get(cacheKey);
    if (inflight) return inflight;
  }

  const loadPromise = computeMergedPlacements(designId).then((data) => {
    placementsCache.set(cacheKey, { expiresAt: Date.now() + PLACEMENTS_CACHE_TTL_MS, data });
    return data;
  }).finally(() => {
    inflightPlacements.delete(cacheKey);
  });

  if (!options?.bypassCache) {
    inflightPlacements.set(cacheKey, loadPromise);
  }
  return loadPromise;
}

async function computeMergedPlacements(designId?: string): Promise<Record<string, SavedPlacementItem>> {
  const base = initialPlacementsData as unknown as Record<string, SavedPlacementItem>;
  const filteredBase: Record<string, SavedPlacementItem> = {};
  const prefix = designId ? `${designId}__` : '';

  for (const [k, v] of Object.entries(base)) {
    if (!designId || k.startsWith(prefix)) {
      filteredBase[k] = v;
    }
  }

  // Primary source of truth: Supabase Postgres `public."ClothingCuratedPlacement"`
  const pg = getPostgresSql();
  if (pg) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const pgQuery = designId
        ? pg`
            SELECT key, data
            FROM public."ClothingCuratedPlacement"
            WHERE key LIKE ${`${prefix}%`}
          `
        : pg`SELECT key, data FROM public."ClothingCuratedPlacement"`;

      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          resetPostgresSql();
          reject(new Error('Postgres ClothingCuratedPlacement read timed out'));
        }, 4500);
      });

      const pgRows = await Promise.race([pgQuery, timeout]);
      for (const row of pgRows) {
        if (!row?.key || !row?.data) continue;
        try {
          const parsed = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            filteredBase[String(row.key)] = parsed as SavedPlacementItem;
          }
        } catch {
          // Ignore malformed JSON placement entry
        }
      }
    } catch (err) {
      resetPostgresSql();
      console.warn('[studios] Failed reading Postgres ClothingCuratedPlacement:', err);
    } finally {
      if (timer) clearTimeout(timer);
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
      const existing = filteredBase[row.key];
      let localData: SavedPlacementItem | null = null;
      try {
        const parsed = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          localData = parsed as SavedPlacementItem;
        }
      } catch {
        localData = null;
      }
      if (!localData) continue;
      const pgTs = existing?.savedAt ? Date.parse(existing.savedAt) : 0;
      const localTs = localData?.savedAt ? Date.parse(localData.savedAt) : 0;
      if (!existing || localTs > pgTs) {
        filteredBase[row.key] = localData;
      }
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

async function upsertPgPlacementsBatch(
  entries: Array<[string, SavedPlacementItem]>,
): Promise<boolean> {
  if (entries.length === 0) return true;
  const keys = entries.map(([k]) => k);
  const dataJsonStrings = entries.map(([, v]) => JSON.stringify(v));

  for (let attempt = 0; attempt < 2; attempt++) {
    const pg = getPostgresSql();
    if (!pg) return true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const writePromise = pg`
        INSERT INTO public."ClothingCuratedPlacement" (key, data, "updatedAt")
        SELECT u.k, u.d::jsonb, NOW()
        FROM unnest(${keys}::text[], ${dataJsonStrings}::text[]) AS u(k, d)
        ON CONFLICT (key) DO UPDATE
        SET data = EXCLUDED.data, "updatedAt" = NOW()
      `;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          resetPostgresSql();
          reject(new Error('Postgres placement write timed out'));
        }, 6000);
      });
      await Promise.race([writePromise, timeoutPromise]);
      return true;
    } catch (err) {
      resetPostgresSql();
      console.warn(`[studios] Postgres save-placement attempt ${attempt + 1} failed:`, err);
      if (attempt === 1) return false;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  return false;
}

// 1. Saved Placements Read / Persist
studiosRouter.get('/clothing-designs/save-placement', async (c) => {
  const designId = c.req.query('designId')?.trim() || undefined;
  const bypass = Boolean(c.req.query('_t') || c.req.header('authorization'));
  const placements = await getMergedPlacements(designId, { bypassCache: bypass });
  c.header(
    'Cache-Control',
    bypass
      ? 'no-store, no-cache, must-revalidate, proxy-revalidate'
      : 'public, max-age=60, stale-while-revalidate=300',
  );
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

  const entries = Object.entries(updates);
  if (getPostgresSql() && entries.length > 0) {
    const pgSaved = await upsertPgPlacementsBatch(entries);
    if (!pgSaved) {
      return c.json(
        { error: 'Database temporarily unavailable while saving placement. Please retry.' },
        503,
      );
    }
  }

  for (const [k, v] of entries) {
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

  invalidatePlacementsCache();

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
  const limit = Math.min(240, Math.max(1, Math.floor(Number(c.req.query('limit')) || 36)));
  const theme = c.req.query('theme')?.toLowerCase() || null;
  const q = c.req.query('q')?.toLowerCase().trim() || null;
  const garmentParam = c.req.query('garment')?.toLowerCase() || null;
  const targetGarment = garmentParam || 'regular-t-shirt';
  const bypass = Boolean(c.req.query('_t') || c.req.header('authorization'));

  const { getCatalogVersion, getLiveProducts } = await import('../services/catalog');
  const cacheKey = `${getCatalogVersion()}:${placementsVersion}:${requestedId || ''}:${page}:${limit}:${theme || ''}:${q || ''}:${targetGarment}:${garmentParam ? '1' : '0'}`;
  const now = Date.now();
  if (!bypass) {
    const cached = designsResponseCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      c.header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      return c.json(cached.payload);
    }
  }

  let designs = (designManifestData.designs as Array<Record<string, any>>).slice();
  if (requestedId) {
    designs = designs.filter((d) => d.id === requestedId);
  }

  const { products: liveProducts } = await getLiveProducts({ limit: 5000 });
  const dbMap = new Map<string, { id: string; name: string; basePrice: number }>();
  for (const p of liveProducts) {
    if (String(p.id || '').startsWith('design-') || String(p.slug || '').startsWith('design-')) {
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

  const payload = { success: true, ok: true, page, limit, total, totalPages, designs: sanitized };
  designsResponseCache.set(cacheKey, { expiresAt: Date.now() + DESIGNS_CACHE_TTL_MS, payload });
  c.header(
    'Cache-Control',
    bypass ? 'no-store, max-age=0' : 'public, max-age=60, stale-while-revalidate=300',
  );
  return c.json(payload);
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
studiosRouter.get('/admin/magazine-templates', async (c) => {
  const magProducts = (productsData as Array<Record<string, any>>).filter(
    (p) => p.categorySlug === 'magazine',
  );
  const productMap = new Map<string, Record<string, any>>();
  for (const p of magProducts) {
    productMap.set(String(p.id), p);
    if (p.slug) productMap.set(String(p.slug), p);
  }
  const dbTpls = await db.select().from(magazineTemplates).orderBy(desc(magazineTemplates.createdAt));
  const customTpls = dbTpls.map((t) => ({
    id: t.id,
    slug: t.slug,
    name: t.name,
    category: t.category,
    description: t.description,
    coverImage: t.coverImage || '',
    badge: t.badge || 'NEW',
    price: t.price,
    pageCount: Array.isArray(t.pages) ? t.pages.length : 0,
    pages: t.pages,
  }));
  const templates = MAGAZINE_TEMPLATE_CATALOG.map((tpl) => {
    const match = productMap.get(tpl.id) || productMap.get(tpl.slug);
    return {
      ...tpl,
      name: match?.name || tpl.name,
      price: typeof match?.basePrice === 'number' ? match.basePrice : tpl.id === 'tpl_fashion_1' ? 1 : 499,
      description: match?.description || tpl.description,
    };
  });
  const known = new Set(customTpls.map((t) => t.id));
  return c.json([...customTpls, ...templates.filter((t) => !known.has(t.id))], 200, {
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
  });
});

// ─── Wall Studio Layouts (GET + Admin POST) ───────────────────────────────────
studiosRouter.get('/wall-studio/layouts', async (c) => {
  try {
    const dbLayouts = await db.select().from(wallLayouts).where(eq(wallLayouts.published, true));
    if (dbLayouts.length > 0) {
      const merged = [
        ...dbLayouts,
        ...FREGORO_LAYOUTS.filter((l) => !dbLayouts.some((saved) => saved.slug === l.slug)),
      ];
      return c.json({ success: true, layouts: merged });
    }
  } catch (err) {
    console.warn('[wall-studio/layouts] fallback to static layouts:', err);
  }
  return c.json({ success: true, layouts: FREGORO_LAYOUTS });
});

studiosRouter.post('/wall-studio/layouts', async (c) => {
  const user = await getUserFromRequest(c.req.header('authorization'));
  if (!user || (!user.isAdmin && !isSuperAdminEmail(user.email))) {
    return c.json({ success: false, message: 'Unauthorized. Admin access is required.' }, 401);
  }
  const body = (await c.req.json()) as Record<string, any>;
  if (!body.name || !body.slug || !Array.isArray(body.slots)) {
    return c.json({ success: false, message: 'Missing required layout parameters' }, 400);
  }

  const { getPostgresSql } = await import('../db');
  const { invalidateCatalogCache } = await import('../services/catalog');
  const sql = getPostgresSql();

  const existing = await db.select().from(wallLayouts).where(eq(wallLayouts.slug, String(body.slug))).limit(1);
  const pgExisting = sql
    ? await sql`SELECT * FROM public."WallLayout" WHERE slug = ${String(body.slug)} LIMIT 1`.catch(() => [])
    : [];

  const version = Number(pgExisting[0]?.version ?? existing[0]?.version ?? 0) + 1;
  const layoutId = String(pgExisting[0]?.id ?? existing[0]?.id ?? `layout_${Date.now()}`);
  const wallWidthMm = Number(body.wallWidthMm || 1600);
  const wallHeightMm = Number(body.wallHeightMm || 1050);
  const basePrice = Math.round(Number(body.basePrice || 699));
  const compareAtPrice =
    body.compareAtPrice !== null && body.compareAtPrice !== undefined && body.compareAtPrice !== ''
      ? Math.round(Number(body.compareAtPrice))
      : null;

  const payload = {
    slug: String(body.slug),
    name: String(body.name),
    description: String(body.description || ''),
    badge: typeof body.badge === 'string' ? body.badge : null,
    wallWidthMm,
    wallHeightMm,
    coverageLabel:
      String(body.coverageLabel || `${Math.round(wallWidthMm / 10)} × ${Math.round(wallHeightMm / 10)} cm`),
    physicalPrintCount: Number(body.physicalPrintCount || body.slots.length),
    logicalArtworkCount: Number(body.logicalArtworkCount || body.slots.length),
    recommendedRoom: typeof body.recommendedRoom === 'string' ? body.recommendedRoom : 'Living Room',
    recommendedWallWidth:
      typeof body.recommendedWallWidth === 'string' ? body.recommendedWallWidth : '2.0 – 2.5 m',
    recommendedThemes: Array.isArray(body.recommendedThemes) ? body.recommendedThemes : [],
    basePrice,
    compareAtPrice,
    slots: body.slots,
    splitGroups: Array.isArray(body.splitGroups) ? body.splitGroups : [],
    published: body.published !== false,
    version,
    updatedAt: new Date(),
  };

  let saved: any = null;
  if (sql) {
    if (pgExisting[0]) {
      const [u] = await sql`
        UPDATE public."WallLayout"
        SET name = ${payload.name},
            description = ${payload.description},
            badge = ${payload.badge},
            "wallWidthMm" = ${payload.wallWidthMm},
            "wallHeightMm" = ${payload.wallHeightMm},
            "coverageLabel" = ${payload.coverageLabel},
            "physicalPrintCount" = ${payload.physicalPrintCount},
            "logicalArtworkCount" = ${payload.logicalArtworkCount},
            "recommendedRoom" = ${payload.recommendedRoom},
            "recommendedWallWidth" = ${payload.recommendedWallWidth},
            "recommendedThemes" = ${payload.recommendedThemes as string[]},
            "basePrice" = ${payload.basePrice},
            "compareAtPrice" = ${payload.compareAtPrice},
            slots = ${JSON.stringify(payload.slots)}::jsonb,
            "splitGroups" = ${JSON.stringify(payload.splitGroups)}::jsonb,
            published = ${payload.published},
            version = ${payload.version},
            "updatedAt" = NOW()
        WHERE id = ${layoutId}
        RETURNING *
      `;
      saved = u;
    } else {
      const [ins] = await sql`
        INSERT INTO public."WallLayout" (
          id, slug, name, description, badge, "wallWidthMm", "wallHeightMm",
          "coverageLabel", "physicalPrintCount", "logicalArtworkCount",
          "recommendedRoom", "recommendedWallWidth", "recommendedThemes",
          "basePrice", "compareAtPrice", slots, "splitGroups",
          published, version, "createdAt", "updatedAt"
        ) VALUES (
          ${layoutId}, ${payload.slug}, ${payload.name}, ${payload.description}, ${payload.badge},
          ${payload.wallWidthMm}, ${payload.wallHeightMm}, ${payload.coverageLabel},
          ${payload.physicalPrintCount}, ${payload.logicalArtworkCount},
          ${payload.recommendedRoom}, ${payload.recommendedWallWidth}, ${payload.recommendedThemes as string[]},
          ${payload.basePrice}, ${payload.compareAtPrice},
          ${JSON.stringify(payload.slots)}::jsonb, ${JSON.stringify(payload.splitGroups)}::jsonb,
          ${payload.published}, ${payload.version}, NOW(), NOW()
        )
        RETURNING *
      `;
      saved = ins;
    }

    // Keep linked wall-studio product in sync if present
    const cleanId = layoutId.replace(/^wall_/, '');
    const cleanSlug = payload.slug.replace(/^wall-layout-/, '');
    await sql`
      UPDATE public."Product"
      SET "basePrice" = ${payload.basePrice}, name = ${payload.name}, "updatedAt" = NOW()
      WHERE id = ${`wall_${cleanId}`} OR id = ${layoutId} OR slug = ${`wall-layout-${cleanSlug}`}
    `.catch(() => {});
  }

  try {
    if (existing[0]) {
      const [u] = await db.update(wallLayouts).set(payload).where(eq(wallLayouts.id, existing[0].id)).returning();
      if (!saved) saved = u;
    } else {
      const [ins] = await db.insert(wallLayouts).values({ id: layoutId, ...payload }).returning();
      if (!saved) saved = ins;
    }
  } catch {
    // Ignore PGlite mirror failures
  }

  invalidateCatalogCache();
  return c.json({ success: true, layout: saved });
});

// ─── Legacy /storage Security Guard (intentionally 404) ───────────────────────
studiosRouter.get('/storage', (c) => {
  return c.text('Not found', 404, {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
});

// ─── Magazine Print-Ready PDF Upload (presigned R2 or proxy fallback) ─────────
studiosRouter.post('/magazine/upload-pdf', async (c) => {
  try {
    const contentType = c.req.header('content-type') || '';
    const sessionId = c.req.header('x-cart-session') || 'guest-default';

    if (contentType.includes('application/json')) {
      const body = (await c.req.json().catch(() => ({}))) as Record<string, any>;
      const fileName = String(body.fileName || 'magazine.pdf');
      const fileType = String(body.fileType || 'application/pdf');
      const fileSize = Number(body.fileSize || 0);

      if (fileType.toLowerCase() !== 'application/pdf' && !fileName.toLowerCase().endsWith('.pdf')) {
        return c.json({ success: false, message: 'Only PDF files are accepted' }, 400);
      }
      if (fileSize > 50 * 1024 * 1024) {
        return c.json({ success: false, message: 'PDF exceeds the 50MB limit' }, 400);
      }
      if (!isR2Configured()) {
        return c.json({ success: false, message: 'Presigned R2 unavailable; use proxy upload' }, 503);
      }

      const presigned = await generatePresignedUploadUrl('magazine-print', fileName, 'application/pdf', 300);
      return c.json({
        success: true,
        mode: 'presigned',
        uploadUrl: presigned.uploadUrl,
        publicUrl: getR2PublicUrl(presigned.objectKey),
        objectKey: presigned.objectKey,
      });
    }

    const fd = await c.req.formData();
    const file = fd.get('file') as File | null;
    if (!file) {
      return c.json({ success: false, message: 'No PDF file provided' }, 400);
    }
    if (file.type.toLowerCase() !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return c.json({ success: false, message: 'Only PDF files are accepted' }, 400);
    }
    if (file.size > 50 * 1024 * 1024) {
      return c.json({ success: false, message: 'PDF exceeds maximum 50MB size limit' }, 413);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await uploadWithLocalFallback({
      buffer,
      fileName: file.name,
      mimeType: 'application/pdf',
      sessionId,
      prefix: 'magazine-print',
    });

    return c.json({
      success: true,
      mode: stored.storage === 'r2' ? 'proxy' : 'local',
      publicUrl: stored.publicUrl,
      objectKey: stored.objectKey,
    });
  } catch (err) {
    console.error('[magazine/upload-pdf] error:', err);
    return c.json({ success: false, message: 'Could not upload the PDF' }, 500);
  }
});

// ─── Customizer Base64 Snapshot + Artwork Multi-Upload ────────────────────────
function parseBase64DataUrl(dataUrl: string): { buffer: Buffer; contentType: string } | null {
  const matches = dataUrl.match(/^data:([A-Za-z0-9-+/+.]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) return null;
  return { contentType: matches[1], buffer: Buffer.from(matches[2], 'base64') };
}

studiosRouter.post('/customizer/upload', async (c) => {
  try {
    const body = (await c.req.json().catch(() => ({}))) as Record<string, any>;
    const sessionId = c.req.header('x-cart-session') || 'guest-default';
    const garmentId = String(body.garmentId || 'tee');
    const uploadedArtworks = Array.isArray(body.uploadedArtworks) ? body.uploadedArtworks : [];

    const saveSnapshot = async (snapshot: unknown, suffix: string): Promise<string | null> => {
      if (!snapshot || typeof snapshot !== 'string') return null;
      if (!snapshot.startsWith('data:image/')) return snapshot;
      const parsed = parseBase64DataUrl(snapshot);
      if (!parsed) return null;
      const stored = await uploadWithLocalFallback({
        buffer: parsed.buffer,
        fileName: `mockup_3d_${garmentId}_${suffix}.png`,
        mimeType: parsed.contentType,
        sessionId,
        prefix: 'customizer',
      });
      return stored.publicUrl;
    };

    let printPdfUrl: string | null = null;
    if (body.magazinePdf && typeof body.magazinePdf === 'string') {
      if (body.magazinePdf.startsWith('data:')) {
        const parsed = parseBase64DataUrl(body.magazinePdf);
        if (parsed) {
          const rawName = String(body.filename || `magazine_print_${Date.now()}.pdf`);
          const pdfName = rawName.endsWith('.pdf') ? rawName : `${rawName}.pdf`;
          const stored = await uploadWithLocalFallback({
            buffer: parsed.buffer,
            fileName: pdfName,
            mimeType: 'application/pdf',
            sessionId,
            prefix: 'magazine-print',
          });
          printPdfUrl = stored.publicUrl;
        }
      } else if (body.magazinePdf.startsWith('http://') || body.magazinePdf.startsWith('https://')) {
        printPdfUrl = body.magazinePdf;
      }
    }

    const [
      currentPreviewUrl,
      frontPreviewUrl,
      backPreviewUrl,
      leftSleevePreviewUrl,
      rightSleevePreviewUrl,
    ] = await Promise.all([
      saveSnapshot(body.currentSnapshot, 'current'),
      saveSnapshot(body.frontSnapshot, 'front'),
      saveSnapshot(body.backSnapshot, 'back'),
      saveSnapshot(body.leftSleeveSnapshot, 'left_sleeve'),
      saveSnapshot(body.rightSleeveSnapshot, 'right_sleeve'),
    ]);

    const processedArtworks: Array<{ name: string; url: string; side: string; placement?: string }> = [];
    for (let i = 0; i < uploadedArtworks.length; i++) {
      const art = uploadedArtworks[i];
      if (!art) continue;
      const rawUrl = art.dataUrl || art.url || '';
      let finalArtworkUrl = rawUrl;
      if (typeof rawUrl === 'string' && rawUrl.startsWith('data:image/')) {
        const parsed = parseBase64DataUrl(rawUrl);
        if (parsed) {
          const safeName = String(art.name || `artwork_${i + 1}`).replace(/[^a-zA-Z0-9._-]/g, '_');
          const stored = await uploadWithLocalFallback({
            buffer: parsed.buffer,
            fileName: `art_${i + 1}_${safeName}.png`,
            mimeType: parsed.contentType,
            sessionId,
            prefix: 'customizer',
          });
          finalArtworkUrl = stored.publicUrl;
        }
      }
      processedArtworks.push({
        name: art.name || `Graphic #${i + 1}`,
        url: finalArtworkUrl,
        side: art.side || 'front',
        placement: art.placementTarget || art.placement || undefined,
      });
    }

    const frontArt = processedArtworks.find((a) => a.side === 'front') || processedArtworks[0];
    const backArt = processedArtworks.find((a) => a.side === 'back');
    const leftSleeveArt = processedArtworks.find((a) => a.side === 'left-sleeve');
    const rightSleeveArt = processedArtworks.find((a) => a.side === 'right-sleeve');

    const frontDesignFileUrl = frontArt?.url || null;
    const backDesignFileUrl = backArt?.url || null;
    const leftSleeveDesignFileUrl = leftSleeveArt?.url || null;
    const rightSleeveDesignFileUrl = rightSleeveArt?.url || null;
    const designFileUrl =
      printPdfUrl ||
      frontDesignFileUrl ||
      backDesignFileUrl ||
      leftSleeveDesignFileUrl ||
      rightSleeveDesignFileUrl ||
      null;

    return c.json({
      success: true,
      printPdfUrl,
      currentPreviewUrl,
      frontPreviewUrl,
      backPreviewUrl,
      leftSleevePreviewUrl,
      rightSleevePreviewUrl,
      previewFileUrl: currentPreviewUrl || frontPreviewUrl || backPreviewUrl,
      frontDesignFileUrl,
      backDesignFileUrl,
      leftSleeveDesignFileUrl,
      rightSleeveDesignFileUrl,
      designFileUrl,
      uploadedArtworks: processedArtworks,
    });
  } catch (err) {
    console.error('[customizer/upload] error:', err);
    return c.json({ success: false, message: 'Failed to process customizer uploads' }, 500);
  }
});

// ─── Wall Studio Catalog, Themes, Pricing & Recommendations ───────────────────
studiosRouter.get('/wall-studio/layouts/:slug', async (c) => {
  const slug = c.req.param('slug');
  try {
    const found = await db
      .select()
      .from(wallLayouts)
      .where(sql`${wallLayouts.slug} = ${slug} OR ${wallLayouts.id} = ${slug}`)
      .limit(1);
    if (found[0]) {
      return c.json({ success: true, layout: found[0] });
    }
  } catch (err) {
    console.warn('[wall-studio/layouts/:slug] DB lookup fallback:', err);
  }
  const fallback = getLayoutById(slug);
  if (fallback) {
    return c.json({ success: true, layout: fallback });
  }
  return c.json({ success: false, message: 'Layout not found' }, 404);
});

studiosRouter.get('/wall-studio/posters', (c) => {
  const search = (c.req.query('q') || '').toLowerCase();
  const theme = c.req.query('theme') || '';
  const orientation = c.req.query('orientation') || '';
  const isSplit = c.req.query('isSplit');
  const isHero = c.req.query('isHero');

  let filtered = [...FREGORO_ARTWORKS];
  if (theme && theme !== 'all') filtered = filtered.filter((p) => p.themeSlug === theme);
  if (orientation) filtered = filtered.filter((p) => p.orientation === orientation);
  if (isSplit === 'true') filtered = filtered.filter((p) => p.isSplitCompatible);
  if (isHero === 'true') filtered = filtered.filter((p) => p.heroCompatible);
  if (search) {
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(search) ||
        p.themeSlug.toLowerCase().includes(search) ||
        p.tags.some((t) => t.toLowerCase().includes(search)),
    );
  }
  return c.json({ success: true, posters: filtered }, 200, {
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
  });
});

studiosRouter.get('/wall-studio/prebuilt', (c) => {
  return c.json({ success: true, prebuiltWalls: FREGORO_PREBUILT_WALLS }, 200, {
    'Cache-Control': 'public, max-age=120, stale-while-revalidate=600',
  });
});

studiosRouter.get('/wall-studio/prebuilt/:slug', (c) => {
  const wall = getPrebuiltWallBySlug(c.req.param('slug'));
  if (!wall) return c.json({ success: false, message: 'Prebuilt wall not found' }, 404);
  return c.json({ success: true, prebuiltWall: wall });
});

studiosRouter.get('/wall-studio/themes', (c) => {
  return c.json({ success: true, themes: FREGORO_THEMES }, 200, {
    'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
  });
});

studiosRouter.post('/wall-studio/pricing', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, any>;
  if (!body.layoutId) {
    return c.json({ success: false, message: 'Missing layoutId' }, 400);
  }
  const pricing = verifyWallPriceServer(String(body.layoutId), body.selections || {});
  if (!pricing) {
    return c.json({ success: false, message: 'Layout not found for pricing' }, 404);
  }
  return c.json({ success: true, pricing });
});

studiosRouter.post('/wall-studio/recommend', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, any>;
  if (!body.slot || !body.layout) {
    return c.json({ success: false, message: 'Missing slot or layout data' }, 400);
  }
  const recommendations = getSlotRecommendations(
    body.slot,
    body.layout,
    body.currentSelections || {},
    body.themeSlug || 'all',
  );
  return c.json({ success: true, recommendations: recommendations.slice(0, 15) });
});
