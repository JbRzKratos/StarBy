import { API_BASE } from '@/lib/api';
import type { ClothingDesignEntry } from './types';

const designCache = new Map<string, ClothingDesignEntry>();
const pendingRequests = new Map<string, Promise<ClothingDesignEntry | null>>();

export function getCachedDesign(id: string): ClothingDesignEntry | null {
  return designCache.get(id) || null;
}

export async function loadDesign(id: string): Promise<ClothingDesignEntry | null> {
  if (designCache.has(id)) return designCache.get(id)!;
  const inflight = pendingRequests.get(id);
  if (inflight) return inflight;

  const p = fetch(`${API_BASE}/api/clothing-designs?id=${encodeURIComponent(id)}&limit=1`)
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      const entry = (data?.designs?.[0] as ClothingDesignEntry | undefined) || null;
      if (entry) designCache.set(id, entry);
      return entry;
    })
    .catch(() => null)
    .finally(() => pendingRequests.delete(id));

  pendingRequests.set(id, p);
  return p;
}

export function prefetchDesign(id: string) {
  if (!designCache.has(id)) {
    void loadDesign(id);
  }
}
