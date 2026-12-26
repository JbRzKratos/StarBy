import { desc, eq } from 'drizzle-orm';
import { db, getPostgresSql, resetPostgresSql } from '../db';
import {
  categories as categoriesTable,
  coupons as couponsTable,
  limitedEditions as limitedEditionsTable,
  limitedEditionStock as limitedEditionStockTable,
  magazineTemplates as magazineTemplatesTable,
  products as productsTable,
  productVariants as productVariantsTable,
  wallLayouts as wallLayoutsTable,
} from '../db/schema';
import categoriesSeed from '../../../src/data/categories.json';
import productsSeed from '../../../src/data/products.json';
import wallLayoutsSeed from '../../../src/data/wall-studio/layouts.json';
import { MAGAZINE_TEMPLATE_CATALOG } from '../../../src/data/magazineTemplates/catalog';
import {
  GARMENT_PRICING,
  normalizeGarmentId,
  PLAIN_PRODUCT_TO_GARMENT,
} from '../../../src/lib/garment-pricing';

export interface LiveVariant {
  id: string;
  productId: string;
  name: string;
  color: string;
  colorHex: string;
  price: number;
  images: string[];
  inStock: boolean;
  reorderThreshold: number;
  stockQuantity: number;
}

export interface LiveProduct {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  categorySlug: string;
  basePrice: number;
  customizable: boolean;
  featured: boolean;
  tags: string[];
  sizes: string[];
  sizePrices: Record<string, number> | null;
  sizeStock: Record<string, unknown> | null;
  cdnThumbnailUrl?: string;
  variants: LiveVariant[];
  createdAt?: string;
}

export interface LiveCategory {
  id?: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  productCount: number;
  featured: boolean;
  gradient: string;
  image: string | null;
  comingSoon?: boolean;
}

export interface LiveWallLayout {
  id: string;
  slug: string;
  name: string;
  description: string;
  badge: string | null;
  wallWidthMm: number;
  wallHeightMm: number;
  coverageLabel: string;
  physicalPrintCount: number;
  logicalArtworkCount: number;
  recommendedRoom: string;
  recommendedWallWidth: string;
  recommendedThemes: string[];
  basePrice: number;
  compareAtPrice: number | null;
  slots: any[];
  splitGroups: any[];
  published: boolean;
  version: number;
  previewImage: string | null;
  sortOrder: number;
}

const CACHE_TTL_MS = 120_000;
const PG_QUERY_TIMEOUT_MS = 10_000;

interface CatalogSnapshot {
  categories: LiveCategory[];
  products: LiveProduct[];
  wallLayouts: LiveWallLayout[];
}

interface CatalogCache {
  expiresAt: number;
  categories?: LiveCategory[];
  products?: LiveProduct[];
  wallLayouts?: LiveWallLayout[];
}

let cache: CatalogCache = { expiresAt: 0 };
let inflightSnapshot: Promise<CatalogSnapshot> | null = null;
let limitedEditionsCache: {
  expiresAt: number;
  editionsRaw: Array<Record<string, any>>;
  stockRaw: Array<Record<string, any>>;
} | null = null;
let catalogVersion = 0;

export function getCatalogVersion(): number {
  return catalogVersion;
}

export function invalidateCatalogCache(): void {
  cache = { expiresAt: 0 };
  inflightSnapshot = null;
  limitedEditionsCache = null;
  catalogVersion += 1;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

function normalizeStringArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map((v) => String(v));
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      // Ignore non-JSON string
    }
  }
  return [];
}

function mapVariantRow(v: Record<string, any>, fallbackPrice: number): LiveVariant {
  return {
    id: String(v.id),
    productId: String(v.productId ?? v.product_id ?? ''),
    name: String(v.name || 'Standard'),
    color: String(v.color || 'Default'),
    colorHex: String(v.colorHex ?? v.color_hex ?? '#0E0E0F'),
    price: Math.round(Number(v.price ?? fallbackPrice ?? 0)),
    images: normalizeStringArray(v.images),
    inStock: v.inStock !== undefined ? Boolean(v.inStock) : v.in_stock !== undefined ? Boolean(v.in_stock) : true,
    reorderThreshold: Number(v.reorderThreshold ?? v.reorder_threshold ?? 5),
    stockQuantity: Number(v.stockQuantity ?? v.stock_quantity ?? 100),
  };
}

function mapProductRow(
  p: Record<string, any>,
  variantsByProductId: Map<string, LiveVariant[]>,
  seedById: Map<string, LiveProduct>,
): LiveProduct {
  const id = String(p.id);
  const seed = seedById.get(id);
  const basePrice = Math.round(Number(p.basePrice ?? p.base_price ?? seed?.basePrice ?? 0));
  const rawVariants = variantsByProductId.get(id);
  const variants =
    rawVariants && rawVariants.length > 0
      ? rawVariants
      : Array.isArray(p.variants) && p.variants.length > 0
        ? p.variants.map((v: Record<string, any>) => mapVariantRow(v, basePrice))
        : seed?.variants || [];

  const parsedSizePrices = parseJsonField<Record<string, number> | null>(
    p.sizePrices ?? p.size_prices ?? seed?.sizePrices ?? null,
    null,
  );
  const parsedSizeStock = parseJsonField<Record<string, unknown> | null>(
    p.sizeStock ?? p.size_stock ?? seed?.sizeStock ?? null,
    null,
  );
  const tags = normalizeStringArray(p.tags ?? seed?.tags);
  const sizes = normalizeStringArray(p.sizes ?? seed?.sizes);

  return {
    id,
    slug: String(p.slug || seed?.slug || id),
    name: String(p.name || seed?.name || id),
    tagline: String(p.tagline ?? seed?.tagline ?? ''),
    description: String(p.description ?? seed?.description ?? ''),
    categorySlug: String(p.categorySlug ?? p.category_slug ?? seed?.categorySlug ?? 'tees'),
    basePrice,
    customizable: p.customizable !== undefined ? Boolean(p.customizable) : Boolean(seed?.customizable),
    featured: p.featured !== undefined ? Boolean(p.featured) : Boolean(seed?.featured),
    tags: tags.length > 0 ? tags : seed?.tags || [],
    sizes: sizes.length > 0 ? sizes : seed?.sizes || [],
    sizePrices: parsedSizePrices,
    sizeStock: parsedSizeStock,
    cdnThumbnailUrl: p.cdnThumbnailUrl ?? p.cdn_thumbnail_url ?? seed?.cdnThumbnailUrl,
    variants,
    createdAt: p.createdAt ? new Date(p.createdAt).toISOString() : undefined,
  };
}

function getSeedProducts(): LiveProduct[] {
  return (productsSeed as Array<Record<string, any>>).map((p) => {
    const bp = Math.round(Number(p.basePrice || 0));
    return {
      id: String(p.id),
      slug: String(p.slug || p.id),
      name: String(p.name || p.id),
      tagline: String(p.tagline || ''),
      description: String(p.description || ''),
      categorySlug: String(p.categorySlug || 'tees'),
      basePrice: bp,
      customizable: Boolean(p.customizable),
      featured: Boolean(p.featured),
      tags: Array.isArray(p.tags) ? p.tags.map(String) : [],
      sizes: Array.isArray(p.sizes) ? p.sizes.map(String) : [],
      sizePrices: p.sizePrices && typeof p.sizePrices === 'object' ? (p.sizePrices as Record<string, number>) : null,
      sizeStock: p.sizeStock && typeof p.sizeStock === 'object' ? (p.sizeStock as Record<string, unknown>) : null,
      cdnThumbnailUrl: typeof p.cdnThumbnailUrl === 'string' ? p.cdnThumbnailUrl : undefined,
      variants: Array.isArray(p.variants) ? p.variants.map((v: Record<string, any>) => mapVariantRow(v, bp)) : [],
    };
  });
}

async function loadCatalogSnapshot(): Promise<CatalogSnapshot> {
  const now = Date.now();
  if (cache.expiresAt > now && cache.categories && cache.products && cache.wallLayouts) {
    return {
      categories: cache.categories,
      products: cache.products,
      wallLayouts: cache.wallLayouts,
    };
  }

  if (inflightSnapshot) {
    return inflightSnapshot;
  }

  inflightSnapshot = (async (): Promise<CatalogSnapshot> => {
    const seedProducts = getSeedProducts();
    const seedById = new Map<string, LiveProduct>(seedProducts.map((p) => [p.id, p]));
    const seedCatBySlug = new Map<string, Record<string, any>>(
      (categoriesSeed as Array<Record<string, any>>).map((c) => [String(c.slug), c]),
    );

    let liveProducts: LiveProduct[] = [];
    let rawCategories: Array<Record<string, any>> = [];
    let rawWallLayouts: Array<Record<string, any>> = [];

    const sql = getPostgresSql();
    if (sql) {
      try {
        const [pgProds, pgVars, pgCats, pgLayouts] = await withTimeout(
          Promise.all([
            sql`SELECT * FROM public."Product" ORDER BY "createdAt" DESC`,
            sql`SELECT * FROM public."ProductVariant"`,
            sql`SELECT * FROM public."Category" ORDER BY name ASC`,
            sql`SELECT * FROM public."WallLayout" ORDER BY "sortOrder" ASC, "createdAt" DESC`.catch(() => []),
          ]),
          PG_QUERY_TIMEOUT_MS,
          'Postgres catalog load',
        );

        const varsByPid = new Map<string, LiveVariant[]>();
        for (const v of pgVars) {
          const pid = String(v.productId);
          const arr = varsByPid.get(pid) || [];
          arr.push(mapVariantRow(v, 0));
          varsByPid.set(pid, arr);
        }

        if (pgProds.length > 0) {
          // When Postgres holds the catalog (>= 20 products), respect deletions from Postgres;
          // otherwise overlay sparse overrides onto static seed.
          const pgMapped = pgProds.map((p) => mapProductRow(p, varsByPid, seedById));
          if (pgProds.length >= 20) {
            liveProducts = pgMapped;
          } else {
            const map = new Map<string, LiveProduct>(seedProducts.map((p) => [p.id, p]));
            for (const p of pgMapped) map.set(p.id, p);
            liveProducts = Array.from(map.values());
          }
        }
        rawCategories = pgCats as Array<Record<string, any>>;
        rawWallLayouts = pgLayouts as Array<Record<string, any>>;
      } catch (err) {
        resetPostgresSql();
        console.warn('[Catalog] Postgres load failed, falling back cleanly:', err);
        if (cache.categories && cache.products && cache.wallLayouts) {
          cache.expiresAt = Date.now() + 15_000;
          return {
            categories: cache.categories,
            products: cache.products,
            wallLayouts: cache.wallLayouts,
          };
        }
      }
    }

  // Fallback to PGlite when Postgres is unconfigured or returned empty
  if (liveProducts.length === 0) {
    try {
      const [dbProds, dbVars, dbCats, dbLayouts] = await Promise.all([
        db.select().from(productsTable),
        db.select().from(productVariantsTable),
        db.select().from(categoriesTable),
        db.select().from(wallLayoutsTable),
      ]);

      const varsByPid = new Map<string, LiveVariant[]>();
      for (const v of dbVars) {
        const arr = varsByPid.get(v.productId) || [];
        arr.push(mapVariantRow(v, 0));
        varsByPid.set(v.productId, arr);
      }

      liveProducts =
        dbProds.length > 0 ? dbProds.map((p) => mapProductRow(p, varsByPid, seedById)) : seedProducts;
      if (rawCategories.length === 0) rawCategories = dbCats as Array<Record<string, any>>;
      if (rawWallLayouts.length === 0) rawWallLayouts = dbLayouts as Array<Record<string, any>>;
    } catch {
      liveProducts = seedProducts;
    }
  }

  // Build categories merging static metadata like comingSoon
  const catMap = new Map<string, LiveCategory>();
  for (const sc of categoriesSeed as Array<Record<string, any>>) {
    catMap.set(String(sc.slug), {
      slug: String(sc.slug),
      name: String(sc.name),
      tagline: String(sc.tagline || ''),
      description: String(sc.description || ''),
      productCount: Number(sc.productCount || 0),
      featured: Boolean(sc.featured),
      gradient: String(sc.gradient || 'linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%)'),
      image: sc.image ? String(sc.image) : null,
      comingSoon: Boolean(sc.comingSoon),
    });
  }
  for (const c of rawCategories) {
    const slug = String(c.slug);
    const seedCat = seedCatBySlug.get(slug);
    catMap.set(slug, {
      id: c.id ? String(c.id) : undefined,
      slug,
      name: String(c.name || seedCat?.name || slug),
      tagline: String(c.tagline ?? seedCat?.tagline ?? ''),
      description: String(c.description ?? seedCat?.description ?? ''),
      productCount: Number(c.productCount ?? seedCat?.productCount ?? 0),
      featured: c.featured !== undefined ? Boolean(c.featured) : Boolean(seedCat?.featured),
      gradient: String(c.gradient || seedCat?.gradient || 'linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%)'),
      image: c.image !== undefined ? (c.image ? String(c.image) : null) : seedCat?.image ? String(seedCat.image) : null,
      comingSoon: seedCat?.comingSoon ?? false,
    });
  }

  // Recompute live category counts from liveProducts
  const counts = new Map<string, number>();
  for (const p of liveProducts) {
    counts.set(p.categorySlug, (counts.get(p.categorySlug) || 0) + 1);
  }
  const categories = Array.from(catMap.values()).map((cat) => ({
    ...cat,
    productCount: counts.get(cat.slug) ?? cat.productCount,
  }));

  // Build Wall Layouts merging DB rows onto static layouts.json + live Product prices
  const layoutSeedList = wallLayoutsSeed as Array<Record<string, any>>;
  const layoutMap = new Map<string, LiveWallLayout>();
  const mapLayout = (wl: Record<string, any>, fallback?: LiveWallLayout, idx = 0): LiveWallLayout => ({
    id: String(wl.id || fallback?.id),
    slug: String(wl.slug || fallback?.slug || wl.id),
    name: String(wl.name || fallback?.name || wl.id),
    description: String(wl.description ?? fallback?.description ?? ''),
    badge: wl.badge !== undefined ? (wl.badge ? String(wl.badge) : null) : fallback?.badge ?? null,
    wallWidthMm: Number(wl.wallWidthMm ?? wl.wall_width_mm ?? fallback?.wallWidthMm ?? 1600),
    wallHeightMm: Number(wl.wallHeightMm ?? wl.wall_height_mm ?? fallback?.wallHeightMm ?? 1050),
    coverageLabel: String(wl.coverageLabel ?? wl.coverage_label ?? fallback?.coverageLabel ?? '160 × 105 cm'),
    physicalPrintCount: Number(wl.physicalPrintCount ?? wl.physical_print_count ?? fallback?.physicalPrintCount ?? 5),
    logicalArtworkCount: Number(wl.logicalArtworkCount ?? wl.logical_artwork_count ?? fallback?.logicalArtworkCount ?? 5),
    recommendedRoom: String(wl.recommendedRoom ?? wl.recommended_room ?? fallback?.recommendedRoom ?? 'Living Room'),
    recommendedWallWidth: String(wl.recommendedWallWidth ?? wl.recommended_wall_width ?? fallback?.recommendedWallWidth ?? '2.0 – 2.5 m'),
    recommendedThemes: normalizeStringArray(wl.recommendedThemes ?? wl.recommended_themes ?? fallback?.recommendedThemes),
    basePrice: Math.round(Number(wl.basePrice ?? wl.base_price ?? fallback?.basePrice ?? 699)),
    compareAtPrice:
      wl.compareAtPrice !== undefined && wl.compareAtPrice !== null
        ? Math.round(Number(wl.compareAtPrice))
        : wl.compare_at_price !== undefined && wl.compare_at_price !== null
          ? Math.round(Number(wl.compare_at_price))
          : fallback?.compareAtPrice ?? null,
    slots: parseJsonField<any[]>(wl.slots, fallback?.slots || []),
    splitGroups: parseJsonField<any[]>(wl.splitGroups ?? wl.split_groups, fallback?.splitGroups || []),
    published: wl.published !== undefined ? Boolean(wl.published) : fallback?.published ?? true,
    version: Number(wl.version ?? fallback?.version ?? 1),
    previewImage: wl.previewImage ?? wl.preview_image ?? fallback?.previewImage ?? null,
    sortOrder: Number(wl.sortOrder ?? wl.sort_order ?? fallback?.sortOrder ?? idx),
  });

  layoutSeedList.forEach((wl, idx) => {
    const mapped = mapLayout(wl, undefined, idx);
    layoutMap.set(mapped.id, mapped);
  });
  rawWallLayouts.forEach((wl, idx) => {
    const id = String(wl.id);
    const byId = layoutMap.get(id);
    const bySlug = byId || Array.from(layoutMap.values()).find((x) => x.slug === wl.slug);
    const merged = mapLayout(wl, bySlug, idx);
    layoutMap.set(merged.id, merged);
  });

  // Sync Admin product price edits (`wall_<slug>` / `wall-layout-<slug>`) onto matching wall layout
  const prodByKey = new Map<string, LiveProduct>();
  for (const p of liveProducts) {
    prodByKey.set(p.id, p);
    prodByKey.set(p.slug, p);
  }
  const wallLayouts = Array.from(layoutMap.values())
    .map((wl) => {
      const cleanId = wl.id.replace(/^wall_/, '').replace(/^wall-layout-/, '');
      const cleanSlug = wl.slug.replace(/^wall_/, '').replace(/^wall-layout-/, '');
      const linkedProd =
        prodByKey.get(`wall_${wl.id}`) ||
        prodByKey.get(`wall_${cleanId}`) ||
        prodByKey.get(`wall_${cleanSlug}`) ||
        prodByKey.get(`wall-layout-${cleanSlug}`) ||
        prodByKey.get(wl.id);
      if (linkedProd && linkedProd.basePrice > 0) {
        const cleanLinkedName = linkedProd.name
          ? linkedProd.name.replace(/\s*\(\d+\s*Prints?\)\s*$/i, '').trim()
          : '';
        return {
          ...wl,
          basePrice: linkedProd.basePrice,
          name: cleanLinkedName || wl.name,
        };
      }
      return wl;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);

    cache = {
      expiresAt: Date.now() + CACHE_TTL_MS,
      categories,
      products: liveProducts,
      wallLayouts,
    };

    return { categories, products: liveProducts, wallLayouts };
  })().finally(() => {
    inflightSnapshot = null;
  });

  return inflightSnapshot;
}

export async function getLiveCategories(): Promise<LiveCategory[]> {
  const { categories } = await loadCatalogSnapshot();
  return categories;
}

export async function getLiveWallLayouts(includeUnpublished = false): Promise<LiveWallLayout[]> {
  const { wallLayouts } = await loadCatalogSnapshot();
  return includeUnpublished ? wallLayouts : wallLayouts.filter((w) => w.published);
}

export async function getLiveProducts(filters?: {
  category?: string;
  featured?: boolean;
  customizable?: boolean;
  q?: string;
  ids?: string[];
  limit?: number;
}): Promise<{ products: LiveProduct[]; categories: LiveCategory[]; total: number }> {
  const { products, categories } = await loadCatalogSnapshot();
  let filtered = products;

  if (filters?.ids && filters.ids.length > 0) {
    const idSet = new Set(filters.ids);
    filtered = filtered.filter((p) => idSet.has(p.id) || idSet.has(p.slug));
  }
  if (filters?.category && filters.category !== 'all') {
    const cat = filters.category.trim().toLowerCase();
    filtered = filtered.filter((p) => {
      const pc = p.categorySlug.toLowerCase();
      if (cat === 'tees') return pc === 'tees' || pc === 'oversized-tees';
      return pc === cat;
    });
  }
  if (filters?.featured) {
    filtered = filtered.filter((p) => p.featured);
  }
  if (filters?.customizable) {
    filtered = filtered.filter((p) => p.customizable);
  }
  if (filters?.q) {
    const q = filters.q.trim().toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categorySlug.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }

  const total = filtered.length;
  if (filters?.limit && filters.limit > 0) {
    filtered = filtered.slice(0, filters.limit);
  }

  return { products: filtered, categories, total };
}

export async function getLiveProductBySlugOrId(slugOrId: string): Promise<{
  product: LiveProduct;
  category: LiveCategory | null;
  relatedProducts: LiveProduct[];
} | null> {
  const { products, categories } = await loadCatalogSnapshot();
  const key = slugOrId.trim().toLowerCase();
  const product = products.find(
    (p) => p.slug.toLowerCase() === key || p.id.toLowerCase() === key,
  );
  if (!product) return null;

  const category = categories.find((c) => c.slug === product.categorySlug) || null;
  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
    .slice(0, 4);

  return { product, category, relatedProducts };
}

function buildEffectiveGarmentSizePrices(
  garmentId: string,
  liveBasePrice: number,
  dbSizePrices: Record<string, number> | null | undefined,
): Record<string, number> {
  const table = GARMENT_PRICING[garmentId] || GARMENT_PRICING['regular-t-shirt'];
  const baseSizes = table.sizePrices;
  const standardL = baseSizes.L ?? table.basePrice;
  const extendedDelta = Math.max(0, (baseSizes['2XL'] ?? table.basePrice) - standardL);

  if (dbSizePrices && Object.keys(dbSizePrices).length > 0) {
    const dbL = dbSizePrices.L ?? dbSizePrices.M ?? dbSizePrices.S;
    // Check if DB sizePrices still holds the untouched static seed while basePrice changed
    const matchesStaticSeed =
      dbL === standardL && liveBasePrice !== table.basePrice;
    if (!matchesStaticSeed) {
      return dbSizePrices;
    }
  }

  const resolved: Record<string, number> = {};
  for (const size of ['S', 'M', 'L', 'XL', '2XL', 'XXL', '3XL', 'XXXL']) {
    const isExtended = size === '2XL' || size === 'XXL' || size === '3XL' || size === 'XXXL';
    resolved[size] = isExtended ? liveBasePrice + extendedDelta : liveBasePrice;
  }
  return resolved;
}

export async function getLiveMagazineTemplates() {
  const { products } = await loadCatalogSnapshot();
  const magProd = products.find(
    (p) => p.id === 'prod_mag_01' || p.slug === 'fregoro-custom-magazine',
  );
  const defaultMagPrice = magProd?.basePrice ?? 499;

  let dbRows: Array<Record<string, any>> = [];
  const sql = getPostgresSql();
  if (sql) {
    try {
      dbRows = await sql`SELECT * FROM public."MagazineTemplate" ORDER BY "createdAt" DESC`;
    } catch {
      dbRows = [];
    }
  }
  if (dbRows.length === 0) {
    try {
      dbRows = await db.select().from(magazineTemplatesTable).orderBy(desc(magazineTemplatesTable.createdAt));
    } catch {
      dbRows = [];
    }
  }

  const customMapped = dbRows.map((t) => {
    const pages = parseJsonField<any[]>(t.pages, []);
    const linkedProd = products.find((p) => p.id === t.id || p.slug === t.slug);
    return {
      id: String(t.id),
      slug: String(t.slug || t.id),
      name: linkedProd?.name || String(t.name),
      category: String(t.category || 'fashion'),
      description: String(t.description || ''),
      coverImage: t.coverImage ?? t.cover_image ?? '/images/magazine/cover-editorial.jpg',
      badge: String(t.badge || 'NEW'),
      pageCount: pages.length || Number(t.pageCount || 12),
      price: linkedProd?.basePrice ?? Math.round(Number(t.price || defaultMagPrice)),
      pages,
      source: 'database' as const,
    };
  });

  const catalogueMapped = MAGAZINE_TEMPLATE_CATALOG.map((t) => {
    const linkedProd = products.find((p) => p.id === t.id || p.slug === t.slug);
    return {
      ...t,
      name: linkedProd?.name || t.name,
      price: linkedProd?.basePrice ?? t.price ?? defaultMagPrice,
      source: 'catalogue' as const,
    };
  });

  const customIds = new Set(customMapped.map((t) => t.id));
  return {
    templates: [...customMapped, ...catalogueMapped.filter((t) => !customIds.has(t.id))],
    savedCount: customMapped.length,
    catalogueCount: catalogueMapped.length,
  };
}

export async function getLivePricesPayload(idParam?: string, includeImages = false) {
  const { products, wallLayouts } = await loadCatalogSnapshot();

  const priceMap: Record<string, number> = {};
  const nameMap: Record<string, string> = {};
  const sizeMap: Record<string, Record<string, number>> = {};
  const variantsMap: Record<string, Array<Omit<LiveVariant, 'images'> | LiveVariant>> = {};
  const productByKey = new Map<string, LiveProduct>();

  for (const p of products) {
    priceMap[p.id] = p.basePrice;
    nameMap[p.id] = p.name;
    productByKey.set(p.id, p);

    if (p.slug) {
      priceMap[p.slug] = p.basePrice;
      nameMap[p.slug] = p.name;
      productByKey.set(p.slug, p);
    }
    if (p.sizePrices && Object.keys(p.sizePrices).length > 0) {
      sizeMap[p.id] = p.sizePrices;
      if (p.slug) sizeMap[p.slug] = p.sizePrices;
    }
    if (p.variants.length > 0) {
      const compactVariants = includeImages
        ? p.variants
        : p.variants.map(({ images: _images, ...rest }) => rest);
      variantsMap[p.id] = compactVariants;
      if (idParam && p.slug) variantsMap[p.slug] = compactVariants;
    }
  }

  // Garment live pricing for 3D Studio, 2D Customizer & Clothing Designs
  const garments: Record<string, { id: string; name: string; basePrice: number; sizePrices: Record<string, number> }> = {};
  for (const [garmentId, table] of Object.entries(GARMENT_PRICING)) {
    const prodId = Object.entries(PLAIN_PRODUCT_TO_GARMENT).find(
      ([k, g]) => g === garmentId && k !== garmentId,
    )?.[0];
    const prod =
      (prodId ? productByKey.get(prodId) : undefined) ||
      productByKey.get(garmentId) ||
      products.find((p) => normalizeGarmentId(p.slug) === garmentId || normalizeGarmentId(p.id) === garmentId);

    const liveBasePrice = prod ? prod.basePrice : table.basePrice;
    const effectiveSizePrices = buildEffectiveGarmentSizePrices(
      garmentId,
      liveBasePrice,
      prod?.sizePrices,
    );
    garments[garmentId] = {
      id: garmentId,
      name: prod?.name || table.name,
      basePrice: liveBasePrice,
      sizePrices: effectiveSizePrices,
    };
  }

  // Wall layouts price map
  const wallLayoutPriceMap: Record<string, number> = {};
  for (const wl of wallLayouts) {
    wallLayoutPriceMap[wl.id] = wl.basePrice;
    if (wl.slug) wallLayoutPriceMap[wl.slug] = wl.basePrice;
    if (priceMap[`wall_${wl.id}`] === undefined) priceMap[`wall_${wl.id}`] = wl.basePrice;
    if (priceMap[`wall-layout-${wl.slug}`] === undefined) priceMap[`wall-layout-${wl.slug}`] = wl.basePrice;
    if (!nameMap[`wall_${wl.id}`]) nameMap[`wall_${wl.id}`] = wl.name;
    if (!nameMap[`wall-layout-${wl.slug}`]) nameMap[`wall-layout-${wl.slug}`] = wl.name;
  }

  let matchedProduct: LiveProduct | null = null;
  if (idParam) {
    const clean = idParam.trim();
    matchedProduct = productByKey.get(clean) || null;
    if (!matchedProduct && PLAIN_PRODUCT_TO_GARMENT[clean]) {
      const mappedGarment = PLAIN_PRODUCT_TO_GARMENT[clean];
      const g = garments[mappedGarment];
      if (g) {
        matchedProduct = {
          id: clean,
          slug: clean,
          name: g.name,
          tagline: '',
          description: '',
          categorySlug: mappedGarment.includes('hoodie') ? 'hoodies' : 'tees',
          basePrice: g.basePrice,
          customizable: true,
          featured: false,
          tags: [],
          sizes: Object.keys(g.sizePrices),
          sizePrices: g.sizePrices,
          sizeStock: null,
          variants: [],
        };
      }
    }
    if (!matchedProduct) {
      const wl = wallLayouts.find(
        (w) => w.id === clean || w.slug === clean || `wall_${w.id}` === clean || `wall-layout-${w.slug}` === clean,
      );
      if (wl) {
        matchedProduct = {
          id: `wall_${wl.id}`,
          slug: `wall-layout-${wl.slug}`,
          name: wl.name,
          tagline: wl.coverageLabel,
          description: wl.description,
          categorySlug: 'wall-studio',
          basePrice: wl.basePrice,
          customizable: true,
          featured: false,
          tags: [],
          sizes: ['Complete Wall Set'],
          sizePrices: null,
          sizeStock: null,
          variants: [],
        };
      }
    }
  }

  return {
    ok: true,
    products: priceMap,
    names: nameMap,
    sizes: sizeMap,
    variants: variantsMap,
    garments,
    wallLayouts: wallLayoutPriceMap,
    ...(matchedProduct ? { product: matchedProduct } : {}),
  };
}

export async function validateCouponFromDb(couponCode: string | undefined, subtotal: number): Promise<{
  valid: boolean;
  code: string | null;
  discount: number;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  message: string;
}> {
  const code = couponCode?.trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      code: null,
      discount: 0,
      discountType: 'fixed',
      discountValue: 0,
      message: 'Please enter a coupon code.',
    };
  }

  let dbCoupon: Record<string, any> | null = null;
  const sql = getPostgresSql();
  if (sql) {
    try {
      const rows = await sql`
        SELECT * FROM public."Coupon" WHERE UPPER(code) = ${code} LIMIT 1
      `;
      if (rows[0]) dbCoupon = rows[0];
    } catch {
      // Fallback below
    }
  }
  if (!dbCoupon) {
    try {
      const rows = await db
        .select()
        .from(couponsTable)
        .where(eq(couponsTable.code, code))
        .limit(1);
      if (rows[0]) dbCoupon = rows[0];
    } catch {
      // Ignore
    }
  }

  if (dbCoupon) {
    const active = dbCoupon.isActive !== undefined ? Boolean(dbCoupon.isActive) : true;
    const rawType = String(dbCoupon.discountType || 'percentage').toLowerCase();
    const discountType: 'percentage' | 'fixed' = rawType.includes('percent') ? 'percentage' : 'fixed';
    const val = Number(dbCoupon.discountValue || 0);

    if (!active) {
      return {
        valid: false,
        code: null,
        discount: 0,
        discountType,
        discountValue: val,
        message: 'This coupon code is no longer active.',
      };
    }
    if (dbCoupon.expiresAt && new Date(dbCoupon.expiresAt).getTime() < Date.now()) {
      return {
        valid: false,
        code: null,
        discount: 0,
        discountType,
        discountValue: val,
        message: 'This coupon code has expired.',
      };
    }
    const maxUses = dbCoupon.maxUses !== null && dbCoupon.maxUses !== undefined ? Number(dbCoupon.maxUses) : null;
    const usageCount = Number(dbCoupon.usageCount || 0);
    if (maxUses !== null && usageCount >= maxUses) {
      return {
        valid: false,
        code: null,
        discount: 0,
        discountType,
        discountValue: val,
        message: 'This coupon has reached its maximum usage limit.',
      };
    }
    const minOrder = Number(dbCoupon.minOrderValue || 0);
    if (minOrder > 0 && subtotal > 0 && subtotal < minOrder) {
      return {
        valid: false,
        code: null,
        discount: 0,
        discountType,
        discountValue: val,
        message: `Minimum order value of ₹${minOrder} required for ${code}.`,
      };
    }

    const rawDiscount =
      discountType === 'percentage' ? Math.round((subtotal * val) / 100) : Math.round(val);
    const discount = subtotal > 0 ? Math.max(0, Math.min(subtotal, rawDiscount)) : Math.max(0, rawDiscount);

    return {
      valid: val > 0,
      code,
      discount,
      discountType,
      discountValue: val,
      message:
        discount > 0
          ? `Coupon ${code} applied! Saved ₹${discount}.`
          : discountType === 'percentage'
            ? `Coupon ${code} applied (${val}% off)!`
            : `Coupon ${code} applied (₹${val} off)!`,
    };
  }

  // Fallback defaults when coupon isn't managed in DB yet
  if (code === 'FREGORO10') {
    const discount = subtotal > 0 ? Math.round(subtotal * 0.1) : 0;
    return {
      valid: true,
      code,
      discount,
      discountType: 'percentage',
      discountValue: 10,
      message: 'Coupon FREGORO10 applied! 10% off.',
    };
  }
  if (code === 'WELCOME100') {
    if (subtotal > 0 && subtotal < 699) {
      return {
        valid: false,
        code: null,
        discount: 0,
        discountType: 'fixed',
        discountValue: 100,
        message: 'Minimum order value of ₹699 required for WELCOME100.',
      };
    }
    return {
      valid: true,
      code,
      discount: 100,
      discountType: 'fixed',
      discountValue: 100,
      message: 'Coupon WELCOME100 applied! ₹100 off.',
    };
  }

  return {
    valid: false,
    code: null,
    discount: 0,
    discountType: 'fixed',
    discountValue: 0,
    message: 'Invalid or expired coupon code.',
  };
}

export async function getLiveLimitedEditions(includeDisabled = false) {
  const { products } = await loadCatalogSnapshot();
  const prodMap = new Map(products.map((p) => [p.id, p]));

  const now = Date.now();
  let editionsRaw: Array<Record<string, any>> = [];
  let stockRaw: Array<Record<string, any>> = [];

  if (limitedEditionsCache && now < limitedEditionsCache.expiresAt) {
    editionsRaw = limitedEditionsCache.editionsRaw;
    stockRaw = limitedEditionsCache.stockRaw;
  } else {
    const sql = getPostgresSql();
    if (sql) {
      try {
        const [pgEds, pgStk] = await Promise.all([
          sql`SELECT * FROM public."LimitedEdition" ORDER BY "createdAt" DESC`,
          sql`SELECT * FROM public."LimitedEditionStock"`.catch(() => []),
        ]);
        editionsRaw = pgEds as Array<Record<string, any>>;
        stockRaw = pgStk as Array<Record<string, any>>;
      } catch {
        editionsRaw = [];
      }
    }

    if (editionsRaw.length === 0) {
      try {
        const [dbEds, dbStk] = await Promise.all([
          db.select().from(limitedEditionsTable).orderBy(desc(limitedEditionsTable.createdAt)),
          db.select().from(limitedEditionStockTable),
        ]);
        editionsRaw = dbEds as Array<Record<string, any>>;
        stockRaw = dbStk as Array<Record<string, any>>;
      } catch {
        editionsRaw = [];
      }
    }

    limitedEditionsCache = {
      expiresAt: now + CACHE_TTL_MS,
      editionsRaw,
      stockRaw,
    };
  }

  return editionsRaw
    .filter((ed) => includeDisabled || Boolean(ed.enabled))
    .map((ed) => {
      const prod = prodMap.get(String(ed.productId));
      const stock = stockRaw.filter((s) => String(s.editionId) === String(ed.id));
      return {
        ...ed,
        product: prod || null,
        stock: stock.map((s) => ({
          ...s,
          variant: prod?.variants.find((v) => v.id === s.variantId) || null,
        })),
      };
    });
}

export async function getLiveLimitedEditionBySlug(slug: string) {
  const all = await getLiveLimitedEditions(true);
  const clean = slug.trim().toLowerCase();
  return (
    all.find(
      (ed: any) =>
        String(ed.slug || '').toLowerCase() === clean ||
        String(ed.id || '').toLowerCase() === clean ||
        String(ed.productId || '').toLowerCase() === clean,
    ) || null
  );
}
