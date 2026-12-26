import { useEffect, useState } from 'react';
import { getRuntimeApiBase } from '@/lib/api';

const TTL_MS = 10_000;

let cachedProductsPayload: { products: any[]; categories?: any[]; fetchedAt: number } | null = null;
let inflightProducts: Promise<{ products: any[]; categories?: any[] } | null> | null = null;

let cachedPricesPayload: { data: any; fetchedAt: number } | null = null;
let inflightPrices: Promise<any | null> | null = null;

export async function fetchLiveCatalog(): Promise<{ products: any[]; categories?: any[] } | null> {
  if (typeof window === 'undefined') return null;
  const now = Date.now();
  if (cachedProductsPayload && now - cachedProductsPayload.fetchedAt < TTL_MS) {
    return cachedProductsPayload;
  }
  if (!inflightProducts) {
    inflightProducts = fetch(`${getRuntimeApiBase()}/api/products`, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        const json = await res.json();
        if (!json || !Array.isArray(json.products)) return null;
        cachedProductsPayload = {
          products: json.products,
          categories: Array.isArray(json.categories) ? json.categories : undefined,
          fetchedAt: Date.now(),
        };
        return cachedProductsPayload;
      })
      .catch(() => null)
      .finally(() => {
        inflightProducts = null;
      });
  }
  return inflightProducts;
}

export async function fetchLivePrices(): Promise<any | null> {
  if (typeof window === 'undefined') return null;
  const now = Date.now();
  if (cachedPricesPayload && now - cachedPricesPayload.fetchedAt < 15_000) {
    return cachedPricesPayload.data;
  }
  if (!inflightPrices) {
    inflightPrices = fetch(`${getRuntimeApiBase()}/api/products/prices`, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json();
        if (!data) return null;
        cachedPricesPayload = { data, fetchedAt: Date.now() };
        return data;
      })
      .catch(() => null)
      .finally(() => {
        inflightPrices = null;
      });
  }
  return inflightPrices;
}

export function mergeLiveProductList<T extends Record<string, any>>(
  initialProducts: T[],
  liveProducts: any[],
  options?: { includeNewFromCategory?: string; featuredOnly?: boolean },
): T[] {
  if (!Array.isArray(liveProducts) || liveProducts.length === 0) return initialProducts;
  const liveById = new Map<string, any>(liveProducts.map((p) => [p.id, p]));
  const liveBySlug = new Map<string, any>(liveProducts.map((p) => [p.slug, p]));
  const seenIds = new Set<string>();

  const merged = initialProducts
    .map((p) => {
      const live = liveById.get(p.id) || (p.slug ? liveBySlug.get(p.slug) : undefined);
      if (!live) return p;
      seenIds.add(live.id);
      return {
        ...p,
        ...live,
        variants:
          Array.isArray(live.variants) && live.variants.length > 0 ? live.variants : p.variants,
      } as T;
    });

  // Append newly created Admin products that weren't in the static snapshot
  for (const live of liveProducts) {
    if (seenIds.has(live.id)) continue;
    if (options?.featuredOnly && !live.featured) continue;
    if (options?.includeNewFromCategory) {
      const c = options.includeNewFromCategory.toLowerCase();
      const pc = String(live.categorySlug || '').toLowerCase();
      const match = c === 'tees' ? pc === 'tees' || pc === 'oversized-tees' : pc === c;
      if (!match) continue;
    }
    merged.push(live as T);
  }

  return merged;
}

export function useLiveProducts<T extends Record<string, any>>(
  initialProducts: T[],
  options?: { includeNewFromCategory?: string; featuredOnly?: boolean },
): T[] {
  const [list, setList] = useState<T[]>(initialProducts);

  useEffect(() => {
    setList(initialProducts);
  }, [initialProducts]);

  useEffect(() => {
    let cancelled = false;
    void fetchLiveCatalog().then((res) => {
      if (cancelled || !res?.products?.length) return;
      setList(mergeLiveProductList(initialProducts, res.products, options));
    });
    return () => {
      cancelled = true;
    };
  }, [initialProducts, options?.includeNewFromCategory, options?.featuredOnly]);

  return list;
}

export function useLiveCategories<T extends Record<string, any>>(initialCategories: T[]): T[] {
  const [categories, setCategories] = useState<T[]>(initialCategories);

  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  useEffect(() => {
    let cancelled = false;
    void fetchLiveCatalog().then((res) => {
      if (cancelled || !res?.categories?.length) return;
      const bySlug = new Map<string, any>(res.categories.map((c) => [c.slug, c]));
      const seen = new Set<string>();
      const merged = initialCategories.map((c) => {
        const live = bySlug.get(c.slug);
        if (!live) return c;
        seen.add(live.slug);
        return { ...c, ...live } as T;
      });
      for (const live of res.categories) {
        if (!seen.has(live.slug)) merged.push(live as T);
      }
      setCategories(merged);
    });
    return () => {
      cancelled = true;
    };
  }, [initialCategories]);

  return categories;
}

export function useLiveProduct<T extends Record<string, any>>(
  initialProduct: T | null,
  slugOrId?: string,
): T | null {
  const [product, setProduct] = useState<T | null>(initialProduct);

  useEffect(() => {
    setProduct(initialProduct);
  }, [initialProduct]);

  useEffect(() => {
    const key = slugOrId || initialProduct?.slug || initialProduct?.id;
    if (!key) return;
    let cancelled = false;
    fetch(`${getRuntimeApiBase()}/api/products/${encodeURIComponent(key)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.product) return;
        setProduct((prev) => ({
          ...(prev || {}),
          ...data.product,
          variants:
            Array.isArray(data.product.variants) && data.product.variants.length > 0
              ? data.product.variants
              : prev?.variants || [],
        }) as T);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slugOrId, initialProduct?.id, initialProduct?.slug]);

  return product;
}
