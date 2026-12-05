import designManifest from '../../data/clothing-designs/design-manifest.json';
import initialPlacements from '../../data/clothing-designs/custom-placements.json';
import productsData from '../../data/products.json';
import { getR2AssetUrl } from '../r2-public';
import type { SavedPlacementItem } from './types';

export interface CatalogArtworkOption {
  id: string;
  name: string;
  fileName: string;
  suggestedPlacement: string;
  calibratedPlacement: SavedPlacementItem | null;
  hidden: boolean;
  removed: boolean;
  colorHint?: 'black' | 'white' | 'any';
  previewUrl: string;
  studioPreviewUrl: string;
  cdnThumbnailUrl: string;
}

export interface CatalogDesignEntry {
  id: string;
  name: string;
  basePrice: number;
  price: number;
  category: string;
  tags: string[];
  defaultSurface: 'front' | 'back' | 'sleeve';
  availableSurfaces: ('front' | 'back' | 'sleeve')[];
  defaultArtworkId: string;
  previewUrl: string;
  studioPreviewUrl: string;
  cdnThumbnailUrl: string;
  compatibleGarments: string[];
  artworks: CatalogArtworkOption[];
}

export interface CatalogPageParams {
  page?: number;
  limit?: number;
  theme?: string | null;
  q?: string | null;
  garment?: string | null;
  id?: string | null;
}

export interface CatalogPageResult {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  designs: CatalogDesignEntry[];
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

function withVersion(url: string | undefined, fallback: string): string {
  if (!url) return fallback;
  return url.includes('&v=') ? url : `${url}&v=v3`;
}

export function getStaticCatalogPage(params: CatalogPageParams): CatalogPageResult {
  const requestedId = params.id?.trim() || null;
  let designs = (designManifest.designs as Array<Record<string, any>>).slice();
  if (requestedId) designs = designs.filter((d) => d.id === requestedId);

  const page = Math.max(1, Math.floor(params.page || 1));
  const limit = Math.min(100, Math.max(1, Math.floor(params.limit || 24)));
  const targetGarment = (params.garment || 'regular-t-shirt').toLowerCase();

  const dbMap = new Map<string, { id: string; name: string; basePrice: number }>();
  for (const p of productsData as Array<Record<string, any>>) {
    if (String(p.id || '').startsWith('design-')) {
      dbMap.set(p.id, { id: p.id, name: p.name, basePrice: p.basePrice });
    }
  }

  const q = params.q?.toLowerCase().trim();
  if (q) {
    const tokens = q.split(/\s+/).filter(Boolean);
    designs = designs.filter((d) => {
      const dbP = dbMap.get(d.id);
      const hay = `${d.name} ${dbP?.name || ''} ${d.id} ${(d.tags || []).join(' ')}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
  }

  const theme = params.theme?.toLowerCase();
  if (theme && theme !== 'all') {
    designs = designs.filter((d) => (d.tags || []).some((t: string) => t.toLowerCase() === theme));
  }

  if (params.garment) {
    designs = designs.filter((d) =>
      (d.compatibleGarments || []).some((g: string) => g.toLowerCase() === targetGarment),
    );
  }

  const total = designs.length;
  const totalPages = Math.ceil(total / limit);
  const offset = (page - 1) * limit;
  const paginated = designs.slice(offset, offset + limit);
  const placements = initialPlacements as unknown as Record<string, SavedPlacementItem>;

  const entries: CatalogDesignEntry[] = paginated.map((d) => {
    const dbProduct = dbMap.get(d.id);
    const livePrice =
      typeof dbProduct?.basePrice === 'number' && dbProduct.basePrice > 0
        ? dbProduct.basePrice
        : d.category === 'hoodies'
          ? 849
          : 639;
    const liveName = dbProduct?.name || d.name;

    const artworks: CatalogArtworkOption[] = (d.artworks || []).map((a: Record<string, any>) => {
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
        const t = cand.placementTarget || '';
        const r = cand.regionId === 'back' || t.includes('back') ? 'back' : t.includes('sleeve') ? 'sleeve' : 'front';
        return isCoordinatePhysicallyInRegion(targetGarment, r, cand.u, cand.v);
      };

      let saved = null as SavedPlacementItem | null;
      const candArt = placements[artKey];
      const candTarget = placements[targetKey];
      if (isArtRegionConsistent(candArt)) saved = candArt;
      else if (isRegionConsistent(candTarget)) saved = candTarget;
      else saved = candTarget || candArt || null;

      if (saved?.removed) saved = null;

      return {
        id: a.id,
        name: a.name,
        fileName: a.fileName,
        suggestedPlacement:
          saved && isArtRegionConsistent(saved)
            ? saved.placementTarget || a.suggestedPlacement
            : a.suggestedPlacement,
        calibratedPlacement: saved,
        hidden: saved?.hidden === true || saved?.opacity === 0,
        removed: saved?.removed === true,
        colorHint: a.colorHint,
        previewUrl: withVersion(a.previewUrl, `/api/clothing-designs/${d.id}/preview?artId=${a.id}&type=thumbnail`),
        studioPreviewUrl: withVersion(a.studioPreviewUrl, `/api/clothing-designs/${d.id}/preview?artId=${a.id}&type=studio`),
        cdnThumbnailUrl: getR2AssetUrl(a.thumbnailObjectKey),
      };
    });

    const defArt = artworks.find((a) => a.id === d.defaultArtworkId) || artworks[0] || null;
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
      cdnThumbnailUrl: defArt?.cdnThumbnailUrl || '',
      compatibleGarments: d.compatibleGarments,
      artworks,
    };
  });

  return { page, limit, total, totalPages, designs: entries };
}
