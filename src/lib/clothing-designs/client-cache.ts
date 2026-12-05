import { getRuntimeApiBase } from '@/lib/api';
import type { ClothingDesignEntry } from './types';

const designCache = new Map<string, ClothingDesignEntry>();
const pendingRequests = new Map<string, Promise<ClothingDesignEntry | null>>();

export function getCachedDesign(id: string): ClothingDesignEntry | null {
  return designCache.get(id) || null;
}

async function loadStaticDesignFallback(id: string): Promise<ClothingDesignEntry | null> {
  try {
    const { getStaticCatalogPage } = await import('./catalog-page');
    const page = getStaticCatalogPage({ id, limit: 1 });
    return (page.designs[0] as unknown as ClothingDesignEntry | undefined) || null;
  } catch {
    return null;
  }
}

export async function loadDesign(id: string): Promise<ClothingDesignEntry | null> {
  if (designCache.has(id)) return designCache.get(id)!;
  const inflight = pendingRequests.get(id);
  if (inflight) return inflight;

  const base = getRuntimeApiBase();
  const p = fetch(`${base}/api/clothing-designs?id=${encodeURIComponent(id)}&limit=1`)
    .then(async (r) => {
      if (!r.ok) return loadStaticDesignFallback(id);
      const data = await r.json().catch(() => null);
      return (
        ((data?.designs?.[0] as ClothingDesignEntry | undefined) || null) ??
        (await loadStaticDesignFallback(id))
      );
    })
    .catch(() => loadStaticDesignFallback(id))
    .then((entry) => {
      if (entry) designCache.set(id, entry);
      return entry;
    })
    .finally(() => pendingRequests.delete(id));

  pendingRequests.set(id, p);
  return p;
}

export function prefetchDesign(id: string) {
  if (!designCache.has(id)) {
    void loadDesign(id);
  }
}
