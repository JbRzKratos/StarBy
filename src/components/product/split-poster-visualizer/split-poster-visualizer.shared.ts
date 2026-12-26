'use client';

import type { ChangeEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import splitPostersCatalog from '@/data/split-posters.json';
import { fetchLivePrices } from '@/lib/live-catalog';
import { useCartStore } from '@/lib/stores/cart-store';
import {
  computeCoverSplitPanels,
  findMatchingSplitVariantPrice,
  getDefaultAspectForSplit,
  getSplitTypeOption,
  inferSplitTypeId,
  resolveSplitPosterUnitPrice,
  SPLIT_GLOSS_SURCHARGE_INR,
  type SplitFinishId,
  type SplitLayoutStyle,
  type SplitOrientation,
  type SplitVariantLike,
} from '@/lib/split-poster-pricing';

export interface CuratedSplitPoster {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  splitFamily: '3-stepped' | '5-stepped' | 'classic-h' | 'classic-v' | 'grid';
  familyLabel: string;
  defaultTypeId: string;
  layoutStyle: SplitLayoutStyle;
  defaultPanels: number;
  defaultOrientation: SplitOrientation;
  gridCols: number | null;
  gridRows: number | null;
  genre: string;
  tags: string[];
  basePrice: number;
  imageUrl: string;
  cdnUrl: string;
  featured: boolean;
}

export const CURATED_SPLIT_POSTERS: CuratedSplitPoster[] = (
  splitPostersCatalog as { splitPosters: CuratedSplitPoster[] }
).splitPosters;

export const LAYOUT_STYLES: SplitLayoutStyle[] = ['classic', 'stepped', 'grid'];
export const CLASSIC_PANELS = [3, 4, 5] as const;
export const STEPPED_PANELS = [3, 5] as const;
export const GRID_OPTIONS = [
  { label: '2×2', cols: 2, rows: 2 },
  { label: '3×2', cols: 3, rows: 2 },
  { label: '3×3', cols: 3, rows: 3 },
] as const;

export const SPLIT_FAMILY_FILTERS = [
  { id: 'all', label: 'All Artworks' },
  { id: '3-stepped', label: '3-Stepped' },
  { id: '5-stepped', label: '5-Stepped' },
  { id: 'classic-h', label: 'Classic Horizon' },
  { id: 'classic-v', label: 'Classic Vertical' },
  { id: 'grid', label: 'Grid Mosaic' },
] as const;

export const SAMPLE_GRADIENT =
  'linear-gradient(135deg, #C45D3E 0%, #3B5EFF 30%, #0E0E0F 60%, #2d1b69 100%)';

const LEGACY_TEMPLATE_MAP: Record<string, string> = {
  'grid-matrix-split-poster': 'grid-3x2',
  prod_split_grid_matrix: 'grid-3x2',
  'classic-horizon-split-poster': 'classic-4-vertical',
  prod_split_classic_triptych: 'classic-4-vertical',
  'stepped-5-split-poster': 'stepped-5',
  prod_split_stepped_5: 'stepped-5',
  'stepped-3-split-poster': 'stepped-3',
  prod_split_stepped_3: 'stepped-3',
};

export function useSplitPosterVisualizerState(isMobile: boolean) {
  const defaultArtwork =
    CURATED_SPLIT_POSTERS.find((p) => p.featured) || CURATED_SPLIT_POSTERS[0] || null;

  const [selectedArtwork, setSelectedArtwork] = useState<CuratedSplitPoster | null>(defaultArtwork);
  const [layoutStyle, setLayoutStyle] = useState<SplitLayoutStyle>(
    defaultArtwork?.layoutStyle || 'stepped',
  );
  const [orientation, setOrientation] = useState<SplitOrientation>(
    defaultArtwork?.defaultOrientation || 'vertical',
  );
  const [panelCount, setPanelCount] = useState<number>(defaultArtwork?.defaultPanels || 3);
  const [gridConfig, setGridConfig] = useState<{ cols: number; rows: number }>({
    cols: defaultArtwork?.gridCols || 3,
    rows: defaultArtwork?.gridRows || 2,
  });
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [measuredAspect, setMeasuredAspect] = useState<number | null>(null);
  const [finish, setFinish] = useState<SplitFinishId>('matte');
  const [livePrices, setLivePrices] = useState<{
    products?: Record<string, number>;
    names?: Record<string, string>;
    variants?: Record<string, SplitVariantLike[]>;
  }>({});
  const [familyFilter, setFamilyFilter] = useState<string>('all');
  const [pickerSearch, setPickerSearch] = useState('');

  const addItem = useCartStore((s) => s.addItem);
  const setCartOpen = useCartStore((s) => s.setCartOpen);

  // Sync URL query params (?poster=<slug|id>&type=...&finish=...) on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const posterParam = sp.get('poster')?.trim();
    const typeParam = sp.get('type')?.trim();
    const finishParam = sp.get('finish')?.trim().toLowerCase();

    if (finishParam === 'gloss' || finishParam === 'matte') {
      setFinish(finishParam);
    }

    let matchedArtwork: CuratedSplitPoster | null = null;
    if (posterParam) {
      matchedArtwork =
        CURATED_SPLIT_POSTERS.find(
          (p) => p.slug === posterParam || p.id === posterParam,
        ) || null;
      if (matchedArtwork) {
        setSelectedArtwork(matchedArtwork);
        setUploadedImage(null);
      }
    }

    const mappedLegacyType = posterParam ? LEGACY_TEMPLATE_MAP[posterParam] : undefined;
    const resolvedTypeId = typeParam || matchedArtwork?.defaultTypeId || mappedLegacyType;
    const opt = getSplitTypeOption(resolvedTypeId);

    if (opt) {
      setLayoutStyle(opt.layoutStyle);
      setOrientation(opt.orientation);
      setPanelCount(opt.panelCount);
      if (opt.cols && opt.rows) {
        setGridConfig({ cols: opt.cols, rows: opt.rows });
      }
    } else if (matchedArtwork) {
      setLayoutStyle(matchedArtwork.layoutStyle);
      setOrientation(matchedArtwork.defaultOrientation);
      setPanelCount(matchedArtwork.defaultPanels);
      if (matchedArtwork.gridCols && matchedArtwork.gridRows) {
        setGridConfig({ cols: matchedArtwork.gridCols, rows: matchedArtwork.gridRows });
      }
    }
  }, []);

  useEffect(() => {
    void fetchLivePrices().then((data) => {
      if (data?.products || data?.names || data?.variants) {
        setLivePrices({
          products: data.products || {},
          names: data.names || {},
          variants: data.variants || {},
        });
      }
    });
  }, []);

  const liveCuratedArtworks = useMemo(
    () =>
      CURATED_SPLIT_POSTERS.map((art) => {
        const liveName = livePrices.names?.[art.id];
        const liveBase = livePrices.products?.[art.id];
        const defaultVarPrice = findMatchingSplitVariantPrice(
          livePrices.variants?.[art.id],
          art.defaultTypeId,
          'matte',
        );
        return {
          ...art,
          name: liveName || art.name,
          basePrice:
            typeof defaultVarPrice === 'number' && defaultVarPrice > 0
              ? defaultVarPrice
              : typeof liveBase === 'number' && liveBase > 0
                ? liveBase
                : art.basePrice,
        };
      }),
    [livePrices],
  );

  const resolvedSelectedArtwork = useMemo(() => {
    if (!selectedArtwork) return null;
    return liveCuratedArtworks.find((a) => a.id === selectedArtwork.id) || selectedArtwork;
  }, [selectedArtwork, liveCuratedArtworks]);

  const selectCuratedArtwork = (art: CuratedSplitPoster) => {
    setSelectedArtwork(art);
    setUploadedImage(null);
    setLayoutStyle(art.layoutStyle);
    setOrientation(art.defaultOrientation);
    setPanelCount(art.defaultPanels);
    if (art.gridCols && art.gridRows) {
      setGridConfig({ cols: art.gridCols, rows: art.gridRows });
    }
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      sp.set('poster', art.slug);
      sp.set('type', art.defaultTypeId);
      sp.set('finish', finish);
      window.history.replaceState(null, '', `${window.location.pathname}?${sp.toString()}`);
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setUploadedImage(url);
  };

  const activeImageSrc = uploadedImage || resolvedSelectedArtwork?.imageUrl || null;
  const activeThumbnailSrc = uploadedImage || resolvedSelectedArtwork?.cdnUrl || 'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev/posters/3 Split Poster.webp';

  useEffect(() => {
    if (!activeImageSrc) {
      setMeasuredAspect(null);
      return;
    }
    let cancelled = false;
    const probe = new Image();
    probe.onload = () => {
      if (!cancelled && probe.naturalWidth > 0 && probe.naturalHeight > 0) {
        setMeasuredAspect(probe.naturalWidth / probe.naturalHeight);
      }
    };
    probe.src = activeImageSrc;
    return () => {
      cancelled = true;
    };
  }, [activeImageSrc]);

  const activeSplitTypeId = useMemo(
    () =>
      inferSplitTypeId({
        layoutStyle,
        orientation,
        panelCount,
        cols: gridConfig.cols,
        rows: gridConfig.rows,
      }),
    [layoutStyle, orientation, panelCount, gridConfig],
  );

  const activeSplitTypeOption = useMemo(
    () => getSplitTypeOption(activeSplitTypeId),
    [activeSplitTypeId],
  );

  const activeSplitProdId =
    resolvedSelectedArtwork?.id || `prod_split_${activeSplitTypeId.replace(/-/g, '_')}`;
  const activeVariants = livePrices.variants?.[activeSplitProdId];
  const adminBasePrice = resolvedSelectedArtwork ? livePrices.products?.[resolvedSelectedArtwork.id] : undefined;
  const staticDefaultPrice = resolvedSelectedArtwork
    ? CURATED_SPLIT_POSTERS.find((p) => p.id === resolvedSelectedArtwork.id)?.basePrice
    : undefined;

  const matchedPrice = findMatchingSplitVariantPrice(activeVariants, activeSplitTypeId, finish);
  const matchedMattePrice = findMatchingSplitVariantPrice(activeVariants, activeSplitTypeId, 'matte');
  const matchedGlossPrice = findMatchingSplitVariantPrice(activeVariants, activeSplitTypeId, 'gloss');

  const currentPrice = useMemo(
    () =>
      resolveSplitPosterUnitPrice({
        splitTypeId: activeSplitTypeId,
        finish,
        variantPrice: matchedPrice,
        adminBasePrice,
        defaultBasePrice: staticDefaultPrice,
      }),
    [activeSplitTypeId, finish, matchedPrice, adminBasePrice, staticDefaultPrice],
  );

  const currentMattePrice = useMemo(
    () =>
      resolveSplitPosterUnitPrice({
        splitTypeId: activeSplitTypeId,
        finish: 'matte',
        variantPrice: matchedMattePrice,
        adminBasePrice,
        defaultBasePrice: staticDefaultPrice,
      }),
    [activeSplitTypeId, matchedMattePrice, adminBasePrice, staticDefaultPrice],
  );

  const glossSurcharge = useMemo(() => {
    const resolvedGloss = resolveSplitPosterUnitPrice({
      splitTypeId: activeSplitTypeId,
      finish: 'gloss',
      variantPrice: matchedGlossPrice,
      adminBasePrice,
      defaultBasePrice: staticDefaultPrice,
    });
    return Math.max(0, resolvedGloss - currentMattePrice);
  }, [activeSplitTypeId, matchedGlossPrice, adminBasePrice, staticDefaultPrice, currentMattePrice]);

  const panelsData = useMemo(() => {
    const fallbackAspect = getDefaultAspectForSplit({
      splitFamily: resolvedSelectedArtwork?.splitFamily,
      layoutStyle,
      orientation,
      panelCount,
    });
    return computeCoverSplitPanels({
      layoutStyle,
      orientation,
      panelCount,
      cols: gridConfig.cols,
      rows: gridConfig.rows,
      imageAspect: measuredAspect || fallbackAspect,
      isMobile,
    });
  }, [
    layoutStyle,
    orientation,
    panelCount,
    gridConfig,
    isMobile,
    measuredAspect,
    resolvedSelectedArtwork?.splitFamily,
  ]);

  const filteredArtworks = useMemo(() => {
    return liveCuratedArtworks.filter((art) => {
      if (familyFilter !== 'all' && art.splitFamily !== familyFilter) return false;
      if (pickerSearch.trim()) {
        const hay = `${art.name} ${art.familyLabel} ${art.genre} ${art.tags.join(' ')}`.toLowerCase();
        const tokens = pickerSearch.toLowerCase().trim().split(/\s+/);
        if (!tokens.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
  }, [liveCuratedArtworks, familyFilter, pickerSearch]);

  const handleOrderPrint = () => {
    const finishLabel = finish === 'gloss' ? 'Gloss Finish' : 'Matte Finish';
    const typeLabel = activeSplitTypeOption?.shortLabel || `${panelCount}-Panel Split`;
    const productId = resolvedSelectedArtwork?.id || `prod_split_${activeSplitTypeId.replace(/-/g, '_')}`;
    const displayName = uploadedImage
      ? `Custom Split Poster — ${typeLabel}`
      : `${resolvedSelectedArtwork?.name || 'Split Poster'} — ${typeLabel}`;

    addItem({
      productId,
      variantId: `var_${productId}_${activeSplitTypeId}_${finish}`,
      name: displayName,
      variant: `${typeLabel} · ${finishLabel}`,
      size: activeSplitTypeOption?.overallSizeIn || undefined,
      price: currentPrice,
      quantity: 1,
      image: activeThumbnailSrc,
      customization: {
        isSplitPoster: true,
        posterSlug: resolvedSelectedArtwork?.slug || null,
        posterName: resolvedSelectedArtwork?.name || null,
        splitTypeId: activeSplitTypeId,
        overallSizeIn: activeSplitTypeOption?.overallSizeIn || null,
        overallSizeCm: activeSplitTypeOption?.overallSizeCm || null,
        panelSizeDetail: activeSplitTypeOption?.panelSizeDetail || null,
        finish: finishLabel,
        layoutStyle,
        orientation,
        panelCount,
        gridConfig,
        uploadedImage,
        previewFileUrl: activeThumbnailSrc,
      },
    });
    setCartOpen(true);
  };

  return {
    selectedArtwork: resolvedSelectedArtwork,
    selectCuratedArtwork,
    layoutStyle,
    setLayoutStyle,
    orientation,
    setOrientation,
    panelCount,
    setPanelCount,
    gridConfig,
    setGridConfig,
    uploadedImage,
    setUploadedImage,
    activeImageSrc,
    finish,
    setFinish,
    currentPrice,
    currentMattePrice,
    glossSurcharge,
    activeSplitTypeId,
    activeSplitTypeOption,
    panelsData,
    filteredArtworks,
    familyFilter,
    setFamilyFilter,
    pickerSearch,
    setPickerSearch,
    handleFileUpload,
    handleOrderPrint,
  };
}
