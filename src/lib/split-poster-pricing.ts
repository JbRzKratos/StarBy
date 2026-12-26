export type SplitLayoutStyle = 'classic' | 'stepped' | 'grid';
export type SplitOrientation = 'vertical' | 'horizontal';
export type SplitFinishId = 'matte' | 'gloss';

export interface SplitTypeOption {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  layoutStyle: SplitLayoutStyle;
  orientation: SplitOrientation;
  panelCount: number;
  cols?: number;
  rows?: number;
  mattePrice: number;
}

export const SPLIT_GLOSS_SURCHARGE_INR = 20;

export const SPLIT_TYPE_OPTIONS: SplitTypeOption[] = [
  {
    id: 'stepped-3',
    label: '3-Stepped Crest',
    shortLabel: '3-Stepped',
    description: '12×18 · 12×22 · 12×18 in (19:11)',
    layoutStyle: 'stepped',
    orientation: 'vertical',
    panelCount: 3,
    mattePrice: 137,
  },
  {
    id: 'stepped-5',
    label: '5-Stepped Crest',
    shortLabel: '5-Stepped',
    description: '8×15 to 8×21 in crest (44:21)',
    layoutStyle: 'stepped',
    orientation: 'vertical',
    panelCount: 5,
    mattePrice: 249,
  },
  {
    id: 'classic-3-vertical',
    label: 'Classic 3-Panel (Side-by-Side)',
    shortLabel: '3-Panel Horizon',
    description: '3 continuous horizontal panels (17:8)',
    layoutStyle: 'classic',
    orientation: 'vertical',
    panelCount: 3,
    mattePrice: 179,
  },
  {
    id: 'classic-4-vertical',
    label: 'Classic 4-Panel (Side-by-Side)',
    shortLabel: '4-Panel Horizon',
    description: '4 continuous panoramic panels (17:6)',
    layoutStyle: 'classic',
    orientation: 'vertical',
    panelCount: 4,
    mattePrice: 214,
  },
  {
    id: 'classic-5-vertical',
    label: 'Classic 5-Panel (Side-by-Side)',
    shortLabel: '5-Panel Horizon',
    description: '5 wide panoramic panels (7:2)',
    layoutStyle: 'classic',
    orientation: 'vertical',
    panelCount: 5,
    mattePrice: 249,
  },
  {
    id: 'classic-3-horizontal',
    label: 'Classic 3-Panel (Top-to-Bottom)',
    shortLabel: '3-Panel Totem',
    description: '3 stacked vertical totem panels',
    layoutStyle: 'classic',
    orientation: 'horizontal',
    panelCount: 3,
    mattePrice: 179,
  },
  {
    id: 'classic-4-horizontal',
    label: 'Classic 4-Panel (Top-to-Bottom)',
    shortLabel: '4-Panel Totem',
    description: '4 stacked vertical totem panels',
    layoutStyle: 'classic',
    orientation: 'horizontal',
    panelCount: 4,
    mattePrice: 214,
  },
  {
    id: 'classic-5-horizontal',
    label: 'Classic 5-Panel (Top-to-Bottom)',
    shortLabel: '5-Panel Totem',
    description: '5 tall vertical totem panels',
    layoutStyle: 'classic',
    orientation: 'horizontal',
    panelCount: 5,
    mattePrice: 249,
  },
  {
    id: 'grid-2x2',
    label: '2×2 Grid Mosaic',
    shortLabel: '2×2 Grid',
    description: '4-tile balanced gallery grid',
    layoutStyle: 'grid',
    orientation: 'vertical',
    panelCount: 4,
    cols: 2,
    rows: 2,
    mattePrice: 214,
  },
  {
    id: 'grid-3x2',
    label: '3×2 Grid Mosaic',
    shortLabel: '3×2 Grid',
    description: '6-tile architectural mosaic (17:16)',
    layoutStyle: 'grid',
    orientation: 'vertical',
    panelCount: 6,
    cols: 3,
    rows: 2,
    mattePrice: 284,
  },
  {
    id: 'grid-3x3',
    label: '3×3 Grid Matrix',
    shortLabel: '3×3 Matrix',
    description: '9-tile full-wall matrix',
    layoutStyle: 'grid',
    orientation: 'vertical',
    panelCount: 9,
    cols: 3,
    rows: 3,
    mattePrice: 389,
  },
];

export const SPLIT_TYPE_MAP: Record<string, SplitTypeOption> = Object.fromEntries(
  SPLIT_TYPE_OPTIONS.map((t) => [t.id, t]),
);

export function getSplitTypeOption(id?: string | null): SplitTypeOption | undefined {
  if (!id) return undefined;
  return SPLIT_TYPE_MAP[id];
}

export function inferSplitTypeId(params: {
  splitTypeId?: string | null;
  layoutStyle?: SplitLayoutStyle | string | null;
  orientation?: SplitOrientation | string | null;
  panelCount?: number | null;
  cols?: number | null;
  rows?: number | null;
  productId?: string | null;
  productSlug?: string | null;
}): string {
  if (params.splitTypeId && SPLIT_TYPE_MAP[params.splitTypeId]) {
    return params.splitTypeId;
  }
  const style = (params.layoutStyle || '').toLowerCase();
  const orient = (params.orientation || 'vertical').toLowerCase() === 'horizontal' ? 'horizontal' : 'vertical';
  const count = Number(params.panelCount || 0);
  const cols = Number(params.cols || 0);
  const rows = Number(params.rows || 0);

  if (style === 'stepped') {
    return count === 5 ? 'stepped-5' : 'stepped-3';
  }
  if (style === 'grid') {
    const total = cols * rows || count;
    if (total >= 9) return 'grid-3x3';
    if (total >= 6) return 'grid-3x2';
    return 'grid-2x2';
  }
  if (style === 'classic') {
    const c = count === 5 ? 5 : count === 4 ? 4 : 3;
    return `classic-${c}-${orient}`;
  }

  const hay = `${params.productId || ''} ${params.productSlug || ''}`.toLowerCase();
  if (hay.includes('stepped-5') || hay.includes('5_stepped') || hay.includes('stepped_5')) return 'stepped-5';
  if (hay.includes('stepped-3') || hay.includes('3_stepped') || hay.includes('stepped_3')) return 'stepped-3';
  if (hay.includes('grid')) return 'grid-3x2';
  if (hay.includes('classic-v') || hay.includes('totem') || hay.includes('vertical')) return 'classic-3-horizontal';
  return 'classic-4-vertical';
}

export interface SplitVariantLike {
  id?: string | null;
  name?: string | null;
  color?: string | null;
  price?: number | null;
}

export function findMatchingSplitVariantPrice(
  variants: SplitVariantLike[] | null | undefined,
  splitTypeId: string,
  finish?: SplitFinishId | string | null,
  explicitVariantId?: string | null,
): number | undefined {
  if (!Array.isArray(variants) || variants.length === 0) return undefined;
  const finishKey = String(finish || '').toLowerCase().includes('gloss') ? 'gloss' : 'matte';
  const finishLabel = finishKey === 'gloss' ? 'gloss' : 'matte';
  const typeOpt = SPLIT_TYPE_MAP[splitTypeId];
  const shortLower = (typeOpt?.shortLabel || splitTypeId).toLowerCase();

  // 1. Exact explicit or deterministic variant ID match (`var_<prodId>_<typeId>_<finish>`)
  const byId = variants.find((v) => {
    const vid = String(v.id || '').toLowerCase();
    if (explicitVariantId && vid === explicitVariantId.toLowerCase()) return true;
    return vid.endsWith(`_${splitTypeId.toLowerCase()}_${finishKey}`);
  });
  if (byId && typeof byId.price === 'number' && byId.price > 0) {
    return Math.round(byId.price);
  }

  // 2. Name / label match ("3-Stepped · Gloss Finish")
  const byName = variants.find((v) => {
    const vn = `${v.name || ''} ${v.color || ''}`.toLowerCase();
    return vn.includes(shortLower) && vn.includes(finishLabel);
  });
  if (byName && typeof byName.price === 'number' && byName.price > 0) {
    return Math.round(byName.price);
  }

  return undefined;
}

export function resolveSplitPosterUnitPrice(params: {
  splitTypeId?: string | null;
  layoutStyle?: SplitLayoutStyle | string | null;
  orientation?: SplitOrientation | string | null;
  panelCount?: number | null;
  cols?: number | null;
  rows?: number | null;
  finish?: SplitFinishId | string | null;
  variantId?: string | null;
  variantName?: string | null;
  productId?: string | null;
  productSlug?: string | null;
  variantPrice?: number | null;
  adminBasePrice?: number | null;
  defaultBasePrice?: number | null;
}): number {
  const typeId = inferSplitTypeId(params);
  const opt = SPLIT_TYPE_MAP[typeId] || SPLIT_TYPE_MAP['classic-3-vertical'];
  const hay = `${params.finish || ''} ${params.variantId || ''} ${params.variantName || ''}`.toLowerCase();
  const isGloss = hay.includes('gloss');

  if (typeof params.adminBasePrice === 'number' && params.adminBasePrice === 1) {
    return 1;
  }

  if (typeof params.variantPrice === 'number' && params.variantPrice > 0) {
    return Math.round(params.variantPrice);
  }

  if (
    typeof params.adminBasePrice === 'number' &&
    params.adminBasePrice > 0 &&
    typeof params.defaultBasePrice === 'number' &&
    params.defaultBasePrice > 0 &&
    params.adminBasePrice !== params.defaultBasePrice
  ) {
    const delta = params.adminBasePrice - params.defaultBasePrice;
    return Math.max(1, Math.round(opt.mattePrice + delta + (isGloss ? SPLIT_GLOSS_SURCHARGE_INR : 0)));
  }

  return opt.mattePrice + (isGloss ? SPLIT_GLOSS_SURCHARGE_INR : 0);
}

export interface ComputedSplitPanel {
  width: string;
  height: string;
  bgPosition: string;
  bgSize: string;
  gridCol?: number;
  gridRow?: number;
}

export function getDefaultAspectForSplit(params: {
  splitFamily?: string | null;
  layoutStyle?: SplitLayoutStyle | string | null;
  orientation?: SplitOrientation | string | null;
  panelCount?: number | null;
}): number {
  const fam = (params.splitFamily || '').toLowerCase();
  if (fam === 'classic-v') return 0.236;
  if (fam === '3-stepped') return 1.731;
  if (fam === '5-stepped') return 2.063;
  if (fam === 'classic-h') return 2.128;
  if (fam === 'grid') return 1.063;
  if (params.layoutStyle === 'classic' && params.orientation === 'horizontal') return 0.236;
  if (params.layoutStyle === 'stepped') return params.panelCount === 5 ? 2.063 : 1.731;
  if (params.layoutStyle === 'grid') return 1.063;
  return 2.0;
}

/**
 * Compute panel pixel boxes + CSS `background-size`/`background-position` using true `cover`
 * scaling against the artwork's natural aspect ratio (`natW / natH`) so images never stretch or
 * squish in any orientation (including tall 1:4.2 vertical totems or wide horizontal panoramas).
 */
export function computeCoverSplitPanels(params: {
  layoutStyle: SplitLayoutStyle;
  orientation: SplitOrientation;
  panelCount: number;
  cols: number;
  rows: number;
  imageAspect?: number | null;
  isMobile?: boolean;
  compact?: boolean;
}): ComputedSplitPanel[] {
  const { layoutStyle, orientation, panelCount, cols, rows, isMobile, compact } = params;
  const imgAspect =
    typeof params.imageAspect === 'number' && Number.isFinite(params.imageAspect) && params.imageAspect > 0.05
      ? params.imageAspect
      : getDefaultAspectForSplit({ layoutStyle, orientation, panelCount });

  let totalW: number;
  let totalH: number;

  if (layoutStyle === 'classic' && orientation === 'horizontal') {
    totalH = compact ? 380 : isMobile ? 460 : 600;
    const minW = compact ? 90 : isMobile ? 105 : 138;
    const maxW = compact ? 185 : isMobile ? 185 : 260;
    totalW = Math.max(minW, Math.min(maxW, Math.round(totalH * imgAspect)));
  } else if (layoutStyle === 'grid') {
    totalW = compact ? 300 : isMobile ? 270 : 540;
    totalH = Math.round((totalW * rows) / cols);
  } else {
    totalW = compact ? 350 : isMobile ? 290 : 740;
    totalH = compact ? 205 : isMobile ? 175 : 420;
  }

  const canvasAspect = totalW / Math.max(1, totalH);
  const imgRenderW = imgAspect >= canvasAspect ? totalH * imgAspect : totalW;
  const imgRenderH = imgAspect >= canvasAspect ? totalH : totalW / imgAspect;
  const cropX = (imgRenderW - totalW) / 2;
  const cropY = (imgRenderH - totalH) / 2;

  const slicePanel = (
    pw: number,
    ph: number,
    panelLeft: number,
    panelTop: number,
    extra?: { gridCol?: number; gridRow?: number },
  ): ComputedSplitPanel => {
    const sizeX = (imgRenderW / Math.max(1, pw)) * 100;
    const sizeY = (imgRenderH / Math.max(1, ph)) * 100;
    const denomX = imgRenderW - pw;
    const denomY = imgRenderH - ph;
    const posX = denomX > 0.5 ? ((cropX + panelLeft) / denomX) * 100 : 50;
    const posY = denomY > 0.5 ? ((cropY + panelTop) / denomY) * 100 : 50;

    return {
      width: `${Math.round(pw)}px`,
      height: `${Math.round(ph)}px`,
      bgPosition: `${Math.max(0, Math.min(100, posX)).toFixed(2)}% ${Math.max(0, Math.min(100, posY)).toFixed(2)}%`,
      bgSize: `${sizeX.toFixed(2)}% ${sizeY.toFixed(2)}%`,
      ...extra,
    };
  };

  if (layoutStyle === 'classic') {
    const isV = orientation === 'vertical';
    const count = Math.max(2, panelCount);
    const results: ComputedSplitPanel[] = [];
    for (let i = 0; i < count; i++) {
      const pw = isV ? totalW / count : totalW;
      const ph = isV ? totalH : totalH / count;
      const left = isV ? i * pw : 0;
      const top = isV ? 0 : i * ph;
      results.push(slicePanel(pw, ph, left, top));
    }
    return results;
  }

  if (layoutStyle === 'stepped') {
    const pCount = panelCount === 5 ? 5 : 3;
    const heights = pCount === 3 ? [0.8, 1, 0.8] : [0.64, 0.82, 1, 0.82, 0.64];
    const pw = totalW / pCount;
    return heights.map((hs, i) => {
      const ph = totalH * hs;
      const top = ((1 - hs) / 2) * totalH;
      return slicePanel(pw, ph, i * pw, top);
    });
  }

  const results: ComputedSplitPanel[] = [];
  const pw = totalW / cols;
  const ph = totalH / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      results.push(slicePanel(pw, ph, c * pw, r * ph, { gridCol: c, gridRow: r }));
    }
  }
  return results;
}

export function getAllowedSplitTypesForFamily(family?: string | null): SplitTypeOption[] {
  const f = (family || '').toLowerCase();
  if (f === '3-stepped' || f === '5-stepped' || f === 'stepped') {
    return SPLIT_TYPE_OPTIONS.filter((t) => t.layoutStyle === 'stepped');
  }
  if (f === 'classic-v') {
    return SPLIT_TYPE_OPTIONS.filter((t) => t.layoutStyle === 'classic' && t.orientation === 'horizontal');
  }
  if (f === 'classic-h' || f === 'classic') {
    return SPLIT_TYPE_OPTIONS.filter((t) => t.layoutStyle === 'classic' && t.orientation === 'vertical');
  }
  if (f === 'grid') {
    return SPLIT_TYPE_OPTIONS.filter((t) => t.layoutStyle === 'grid');
  }
  return SPLIT_TYPE_OPTIONS;
}
