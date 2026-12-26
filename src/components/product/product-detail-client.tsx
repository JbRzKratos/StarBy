'use client';

import { useState, useRef, useMemo, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useGSAP } from '@gsap/react';
import { gsap } from '@/lib/gsap-config';
import type { Product } from '@/data/products';
import { useCartStore } from '@/lib/stores/cart-store';
import { ImageGallery } from './image-gallery';
import { VariantSelector } from './variant-selector';
import { SizeSelector } from './size-selector';
import { ProductReviews } from './product-reviews';
import { useWishlistStore } from '@/lib/stores/wishlist-store';
import { usePrice } from '@/lib/hooks/usePrice';
import { getRuntimeApiBase } from '@/lib/api';
import type { ClothingDesignEntry } from '@/lib/clothing-designs/types';
import {
  APPAREL_CONFIG,
  APPAREL_LIST,
  getApparelPrice,
  type ApparelProductConfig,
  type ApparelColorSwatch,
} from '@/lib/config/apparel-variants';
import { isProductComingSoon } from '@/data/categories';
import { fetchLivePrices, useLiveProduct } from '@/lib/live-catalog';
import {
  POSTER_GLOSS_SURCHARGE_INR,
  resolvePosterUnitPrice,
} from '@/lib/poster-pricing';
import {
  computeCoverSplitPanels,
  findMatchingSplitVariantPrice,
  getAllowedSplitTypesForFamily,
  getDefaultAspectForSplit,
  getSplitTypeOption,
  inferSplitTypeId,
  resolveSplitPosterUnitPrice,
  SPLIT_GLOSS_SURCHARGE_INR,
} from '@/lib/split-poster-pricing';
import { SplitPosterPanel } from './split-poster-panel';
import { ClothingProductModalLoading } from '@/components/shop/clothing-product-modal-loading';
import { prefetchClothingProductModal } from '@/components/shop/clothing-product-modal-prefetch';

// ── Lazy-loaded modals: only downloaded when the user triggers them ───────────
// ClothingProductModal (~51 kB) — only for design- products, on button click
const ClothingProductModal = dynamic(
  () => import('@/components/shop/clothing-product-modal').then((m) => m.ClothingProductModal),
  {
    ssr: false,
    loading: () => <ClothingProductModalLoading />,
  },
);
// SizeFinderModal (~12 kB) — only for apparel, on "Find my size" click
const SizeFinderModal = dynamic(
  () => import('./size-finder-modal').then((m) => m.SizeFinderModal),
  { ssr: false },
);
// SizeChartModal (~12 kB) — on "Size chart" click
const SizeChartModal = dynamic(
  () => import('./size-chart-modal').then((m) => m.SizeChartModal),
  { ssr: false },
);

interface ProductDetailClientProps {
  product: Product;
  /**
   * Resolved on the server so the ~190 KB design manifest is not shipped in the
   * product-page client bundle.
   */
  clothingDesign?: ClothingDesignEntry | null;
}

// Only apparel products get the body-measurement size finder
const APPAREL_CATEGORIES = ['tees', 'hoodies', 'oversized-tees'];

export function ProductDetailClient({
  product: initialProduct,
  clothingDesign: initialClothingDesign = null,
}: ProductDetailClientProps) {
  const product = useLiveProduct(initialProduct) ?? initialProduct;
  const [livePrices, setLivePrices] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchLivePrices().then((data) => {
      if (!cancelled && data) setLivePrices(data);
    });
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  const isWallStudioLayout = Boolean(
    product.categorySlug === 'wall-studio' &&
    (product.id.startsWith('wall_') || product.slug?.startsWith('wall-layout-')),
  );
  const wallLayoutSlug = (product.slug || product.id)
    .replace(/^wall-layout-/, '')
    .replace(/^wall_/, '');
  const isApparelCategory =
    APPAREL_CATEGORIES.includes(product.categorySlug) ||
    product.tags?.includes('clothing-design') ||
    product.tags?.includes('apparel');

  const isPlainApparel = Boolean(
    product.tags?.includes('plain') ||
    product.id.startsWith('plain_') ||
    product.slug?.startsWith('plain')
  );

  const resolvedClothingDesign: ClothingDesignEntry | null =
    initialClothingDesign ||
    (!isPlainApparel && isApparelCategory
      ? {
          id: product.id,
          folder: product.name,
          name: product.name,
          category: (product.categorySlug === 'hoodies' ? 'hoodies' : 'tees') as 'tees' | 'hoodies',
          tags: product.tags || [],
          defaultArtworkId: `art-${product.id}`,
          defaultSurface: 'front' as const,
          availableSurfaces: ['front', 'back'] as ('front' | 'back' | 'sleeve')[],
          previewUrl: product.variants?.[0]?.images?.[0] || '',
          studioPreviewUrl: product.variants?.[0]?.images?.[0] || '',
          status: 'active' as const,
          compatibleGarments: [
            'regular-t-shirt',
            'oversized-t-shirt',
            'acid-wash-t-shirt',
            'hoodie',
          ] as ('regular-t-shirt' | 'oversized-t-shirt' | 'acid-wash-t-shirt' | 'hoodie')[],
          createdAt: new Date().toISOString(),
          artworks: [
            {
              id: `art-${product.id}`,
              fileName: `${product.slug || product.id}.png`,
              name: product.name,
              suggestedPlacement: 'front-center' as const,
              colorHint: 'any' as const,
              originalPath: `${product.slug || product.id}.png`,
              originalObjectKey: '',
              thumbnailObjectKey: '',
              previewObjectKey: '',
              previewUrl: product.variants?.[0]?.images?.[0] || '',
              studioPreviewUrl: product.variants?.[0]?.images?.[0] || '',
            },
          ],
        }
      : null);

  const clothingDesign = resolvedClothingDesign;
  const isApparel = isPlainApparel || !!clothingDesign || isApparelCategory;

  // Garment cut state for apparel
  const [selectedGarmentId, setSelectedGarmentId] = useState<string>(() => {
    if (product.id === 'plain_acid_wash_tee' || product.slug === 'plain-vintage-acid-wash-tee')
      return 'acid-wash-t-shirt';
    if (
      product.id === 'plain_oversized_tee' ||
      product.slug === 'plain-oversized-french-terry-tee' ||
      product.categorySlug === 'oversized-tees'
    )
      return 'oversized-t-shirt';
    if (
      product.id === 'plain_hoodie' ||
      product.slug === 'plain-heavyweight-studio-hoodie' ||
      product.categorySlug === 'hoodies'
    )
      return 'hoodie';
    return 'regular-t-shirt';
  });

  const selectedGarment: ApparelProductConfig =
    APPAREL_CONFIG[selectedGarmentId] || APPAREL_CONFIG['regular-t-shirt'];

  // Color selection for apparel
  const [selectedApparelColor, setSelectedApparelColor] = useState<ApparelColorSwatch>(() => {
    const hint = clothingDesign?.artworks?.[0]?.colorHint;
    if (hint === 'white') {
      const w = selectedGarment.colors.find((c) => c.name.toLowerCase().includes('white'));
      if (w) return w;
    } else if (hint === 'black') {
      const b = selectedGarment.colors.find((c) => c.name.toLowerCase().includes('black'));
      if (b) return b;
    }
    return selectedGarment.colors[0];
  });

  // Keep color valid when garment type changes
  useEffect(() => {
    if (selectedGarment && selectedGarment.colors.length > 0) {
      const matched = selectedGarment.colors.find(
        (c) =>
          c.hex.toLowerCase() === selectedApparelColor.hex.toLowerCase() ||
          c.name === selectedApparelColor.name
      );
      setSelectedApparelColor(matched || selectedGarment.colors[0]);
    }
  }, [selectedGarmentId, selectedGarment, selectedApparelColor.hex, selectedApparelColor.name]);

  const isPoster =
    product.categorySlug === 'posters' ||
    product.categorySlug === 'split-posters' ||
    Boolean(product.tags?.includes('posters')) ||
    Boolean(product.tags?.includes('split-posters'));

  const isSinglePoster = product.categorySlug === 'posters';
  const isSplitPoster = product.categorySlug === 'split-posters';

  const splitFamily = useMemo(() => {
    const tags = (product.tags || []).map((t) => t.toLowerCase());
    if (tags.includes('3-stepped')) return '3-stepped';
    if (tags.includes('5-stepped')) return '5-stepped';
    if (tags.includes('classic-v')) return 'classic-v';
    if (tags.includes('grid')) return 'grid';
    if (tags.includes('classic-h')) return 'classic-h';
    if (product.slug?.includes('stepped-5') || product.id.includes('stepped_5')) return '5-stepped';
    if (product.slug?.includes('stepped-3') || product.id.includes('stepped_3')) return '3-stepped';
    if (product.slug?.includes('grid')) return 'grid';
    return 'classic-h';
  }, [product.tags, product.slug, product.id]);

  const allowedSplitTypes = useMemo(
    () => (isSplitPoster ? getAllowedSplitTypesForFamily(splitFamily) : []),
    [isSplitPoster, splitFamily],
  );

  const [selectedSplitTypeId, setSelectedSplitTypeId] = useState<string>(() =>
    inferSplitTypeId({ productId: product.id, productSlug: product.slug }),
  );
  const [splitFinish, setSplitFinish] = useState<'matte' | 'gloss'>('matte');
  const selectedSplitType = useMemo(
    () => getSplitTypeOption(selectedSplitTypeId) || allowedSplitTypes[0] || getSplitTypeOption('classic-4-vertical')!,
    [selectedSplitTypeId, allowedSplitTypes],
  );

  const [selectedVariant, setSelectedVariant] = useState(0);
  const variant = product.variants[selectedVariant];
  const isGloss = Boolean(variant?.name?.toLowerCase().includes('gloss'));
  const isAluminium = Boolean(
    variant?.name?.toLowerCase().includes('aluminium') ||
    variant?.name?.toLowerCase().includes('sublimation') ||
    variant?.name?.toLowerCase().includes('metal')
  );

  // Available sizes for currently selected garment or poster finish
  const availableSizes = useMemo(() => {
    if (isSplitPoster) {
      return [];
    }
    if (isApparel) {
      return selectedGarment.sizes.map((s) => (s === 'XXL' ? '2XL' : s));
    }
    if (isSinglePoster) {
      if (isAluminium) {
        return ['300x200mm (A4)', '600x300mm', '600x1200mm'];
      }
      return [
        'A6 (4.1" x 5.8")',
        'A5 (5.8" x 8.3")',
        'A4 (8.3" x 11.7")',
        'A3 (11.7" x 16.5")',
        '13" x 19" (Studio)',
      ];
    }
    return product.sizes || ['S', 'M', 'L', 'XL', '2XL'];
  }, [isSplitPoster, isApparel, isSinglePoster, isAluminium, selectedGarment.sizes, product.sizes]);

  const [selectedSize, setSelectedSize] = useState<string>(() => {
    if (product.categorySlug === 'posters') {
      return 'A4 (8.3" x 11.7")';
    }
    const initial = product.sizes?.[0] ?? 'L';
    return initial === 'XXL' ? '2XL' : initial;
  });

  // When switching between paper and aluminium finishes, ensure size updates to a valid option
  useEffect(() => {
    if (isSinglePoster) {
      if (isAluminium && !['300x200mm (A4)', '600x300mm', '600x1200mm'].includes(selectedSize)) {
        setSelectedSize('300x200mm (A4)');
      } else if (!isAluminium && !['A6 (4.1" x 5.8")', 'A5 (5.8" x 8.3")', 'A4 (8.3" x 11.7")', 'A3 (11.7" x 16.5")', '13" x 19" (Studio)'].includes(selectedSize)) {
        setSelectedSize('A4 (8.3" x 11.7")');
      }
    }
  }, [isSinglePoster, isAluminium, selectedSize]);

  const isOneRupeeDesign = product.basePrice === 1 || clothingDesign?.basePrice === 1;
  const selectedApparelPrice = isOneRupeeDesign
    ? 1
    : getApparelPrice(selectedGarmentId, selectedSize, livePrices?.garments);
  const [sizeFinder, setSizeFinder] = useState(false);
  const [sizeChart, setSizeChart] = useState(false);
  const [isClothingModalOpen, setIsClothingModalOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { formatPrice } = usePrice();

  const addItem = useCartStore((state) => state.addItem);
  const setCartOpen = useCartStore((state) => state.setCartOpen);

  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const isWishlisted = useWishlistStore((state) => state.hasItem(product.id));

  useGSAP(
    () => {
      if (!containerRef.current) return;

      gsap.fromTo(
        containerRef.current.children,
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, stagger: 0.15, ease: 'power3.out' },
      );
    },
    { scope: containerRef },
  );

  // Effective price for selected size and finish (handles Split Posters, A6/A5/A4/A3/13x19 poster pricing, aluminium sizes, and +₹20 Gloss surcharge)
  const currentNonApparelPrice = useMemo(() => {
    if (isSplitPoster) {
      const splitVariants =
        (livePrices?.variants?.[product.id] as Array<{ id?: string; name?: string; color?: string; price?: number }> | undefined) ??
        product.variants;
      const variantPrice = findMatchingSplitVariantPrice(splitVariants, selectedSplitType.id, splitFinish);
      return resolveSplitPosterUnitPrice({
        splitTypeId: selectedSplitType.id,
        finish: splitFinish,
        variantPrice,
        adminBasePrice: product.basePrice,
      });
    }
    if (!variant) return product.basePrice;

    if (isSinglePoster || isAluminium) {
      return resolvePosterUnitPrice({
        sizePrices: product.sizePrices as Record<string, number> | null | undefined,
        basePrice: product.basePrice,
        variantPrice: variant.price,
        variantId: variant.id,
        variantName: variant.name,
        size: selectedSize,
        isSinglePoster,
      });
    }

    const base = product.basePrice > 0 ? product.basePrice : variant.price;
    if (product.variants && product.variants.length <= 1) {
      return base;
    }
    return variant.price > 0 ? variant.price : base;
  }, [isSplitPoster, selectedSplitType.id, splitFinish, variant, isAluminium, isSinglePoster, product.basePrice, product.sizePrices, product.variants, selectedSize]);

  const isComingSoon = isProductComingSoon(product);

  const comingSoonCopy = useMemo(() => {
    switch (product.categorySlug) {
      case 'mugs-cups':
        return {
          title: 'Ceramic Stoneware & Drinkware',
          desc: 'This item is part of the upcoming FREGORO Studio Drinkware drop. Custom kiln formulation, high-temperature dishwasher testing, and heat-reactive glazing are in progress.',
          roadmapLink: '/products/mugs-cups',
          roadmapLabel: 'Cups & Mugs Collection',
        };
      case 'stationery':
        return {
          title: 'Archival Stationery & Journals',
          desc: 'This item is part of the upcoming FREGORO Studio Stationery drop. Archival 120 GSM paper selection, lay-flat thread binding, and custom debossing testing are in progress.',
          roadmapLink: '/products/stationery',
          roadmapLabel: 'Stationery Collection',
        };
      case 'accessories':
        return {
          title: 'Signature Studio Accessories',
          desc: 'This item is part of the upcoming FREGORO Accessories drop. Precision CNC alloy molding, matte PVD coating, and tactile hardware testing are in progress.',
          roadmapLink: '/products/accessories',
          roadmapLabel: 'Accessories Collection',
        };
      case 'skins':
      default:
        return {
          title: 'Precision Tech Armor',
          desc: 'This item is part of the upcoming FREGORO Device Skins drop. Precision laser die-cutting, 3M architectural vinyl testing, and device heat vent mapping are in progress.',
          roadmapLink: '/products/skins',
          roadmapLabel: 'Device Skins Collection',
        };
    }
  }, [product.categorySlug]);

  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifySubmitted, setNotifySubmitted] = useState(false);
  const [notifyLoading, setNotifyLoading] = useState(false);
  const [notifyError, setNotifyError] = useState('');

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyEmail || !notifyEmail.includes('@')) {
      setNotifyError('Please enter a valid email address.');
      return;
    }
    setNotifyLoading(true);
    setNotifyError('');
    try {
      const res = await fetch(`${getRuntimeApiBase()}/api/newsletter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: notifyEmail }),
      });
      if (res.ok) {
        setNotifySubmitted(true);
        setNotifyEmail('');
      } else {
        setNotifyError('Unable to join waitlist. Please try again.');
      }
    } catch {
      setNotifyError('Network error. Please try again.');
    } finally {
      setNotifyLoading(false);
    }
  };

  // Gallery images logic: ensure non-apparel never falls back to plain t-shirt images
  const galleryImages = useMemo(() => {
    if (isApparel) {
      if (clothingDesign?.artworks && clothingDesign.artworks.length > 0) {
        return clothingDesign.artworks.map((a) => a.previewUrl);
      }
      if (selectedApparelColor?.allImages && selectedApparelColor.allImages.length > 0) {
        return selectedApparelColor.allImages;
      }
      if (variant?.images && variant.images.length > 0) {
        return variant.images;
      }
      return [product.variants?.[0]?.images?.[0] || ''];
    }

    // Posters & Wall Art: strictly use variant images
    if (variant?.images && variant.images.length > 0) {
      return variant.images;
    }
    if (product.variants?.[0]?.images && product.variants[0].images.length > 0) {
      return product.variants[0].images;
    }
    return [];
  }, [isApparel, clothingDesign, selectedApparelColor, variant, product.variants]);

  const handleAddToCart = () => {
    if (isComingSoon) return;

    if (isApparel) {
      const apparelImg =
        selectedApparelColor?.modelImage ||
        selectedApparelColor?.garmentFrontImage ||
        variant?.images?.[0] ||
        product.variants?.[0]?.images?.[0];

      addItem({
        productId: product.id,
        variantId: `var_${product.id}_${selectedGarment.id}_${selectedApparelColor.name.toLowerCase().replace(/[^a-z0-9]/gi, '')}`,
        name: product.name,
        variant: `${selectedGarment.name} / ${selectedApparelColor.name}`,
        image: apparelImg,
        quantity: 1,
        price: selectedApparelPrice,
        size: selectedSize,
        customization: {
          apparelId: selectedGarment.id,
          apparelName: selectedGarment.name,
          color: selectedApparelColor.name,
          colorHex: selectedApparelColor.hex,
          gsm: selectedGarment.gsm,
          fabric: selectedGarment.fabric,
          previewFileUrl: apparelImg,
        },
      });
      setCartOpen(true);
      return;
    }

    if (isSplitPoster) {
      const finishLabel = splitFinish === 'gloss' ? 'Gloss Finish' : 'Matte Finish';
      const splitImg =
        product.cdnThumbnailUrl ||
        variant?.images?.[0] ||
        product.variants?.[0]?.images?.[0] ||
        '';
      addItem({
        productId: product.id,
        variantId: `var_${product.id}_${selectedSplitType.id}_${splitFinish}`,
        name: `${product.name} — ${selectedSplitType.shortLabel}`,
        variant: `${selectedSplitType.shortLabel} · ${finishLabel}`,
        image: splitImg,
        quantity: 1,
        price: currentNonApparelPrice,
        customization: {
          isSplitPoster: true,
          posterSlug: product.slug,
          posterName: product.name,
          splitTypeId: selectedSplitType.id,
          finish: finishLabel,
          layoutStyle: selectedSplitType.layoutStyle,
          orientation: selectedSplitType.orientation,
          panelCount: selectedSplitType.panelCount,
          gridConfig:
            selectedSplitType.cols && selectedSplitType.rows
              ? { cols: selectedSplitType.cols, rows: selectedSplitType.rows }
              : undefined,
          previewFileUrl: splitImg,
        },
      });
      setCartOpen(true);
      return;
    }

    if (!variant && !isWallStudioLayout) return;
    addItem({
      productId: product.id,
      variantId: variant?.id || 'default',
      name: product.name,
      variant: variant?.name || (isWallStudioLayout ? 'Complete Wall Set' : 'Standard'),
      image: variant?.images?.[0] || product.variants?.[0]?.images?.[0] || '',
      quantity: 1,
      price: currentNonApparelPrice,
      ...(product.sizes && product.sizes.length > 0 ? { size: selectedSize } : {}),
      customization: isWallStudioLayout
        ? {
            layoutId: wallLayoutSlug,
            layoutName: product.name,
          }
        : null,
    });
    setCartOpen(true);
  };

  return (
    <>
      <main className="pt-36 md:pt-40 pb-20">
        <div
          ref={containerRef}
          className="section-container grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16"
        >
          {/* Left: Live Multi-Panel Split Preview for Split Posters, or Gallery */}
          {isSplitPoster ? (
            <div className="bg-graphite border border-smoke/60 rounded-2xl p-6 sm:p-10 flex flex-col items-center justify-center min-h-[420px] sm:min-h-[520px] relative overflow-hidden">
              {(() => {
                const artUrl =
                  product.cdnThumbnailUrl ||
                  variant?.images?.[0] ||
                  product.variants?.[0]?.images?.[0] ||
                  '';
                const { layoutStyle, orientation: orient, panelCount: pCount, cols = 3, rows = 2 } = selectedSplitType;
                const panels = computeCoverSplitPanels({
                  layoutStyle,
                  orientation: orient,
                  panelCount: pCount,
                  cols,
                  rows,
                  imageAspect: getDefaultAspectForSplit({ splitFamily, layoutStyle, orientation: orient, panelCount: pCount }),
                  compact: true,
                });
                return (
                  <div
                    style={{
                      display: layoutStyle === 'grid' ? 'grid' : 'flex',
                      gridTemplateColumns: layoutStyle === 'grid' ? `repeat(${cols}, 1fr)` : undefined,
                      flexDirection: layoutStyle === 'classic' && orient === 'horizontal' ? 'column' : 'row',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    {panels.map((p, i) => (
                      <SplitPosterPanel
                        key={i}
                        width={p.width}
                        height={p.height}
                        bgPosition={p.bgPosition}
                        bgSize={p.bgSize}
                        gradient="linear-gradient(135deg,#1f2937,#0e0e0f)"
                        imageSrc={artUrl}
                      />
                    ))}
                  </div>
                );
              })()}
              <span className="mt-6 font-mono text-[10px] uppercase tracking-widest text-ash">
                {selectedSplitType.label} · {splitFinish === 'gloss' ? 'Gloss Finish' : 'Matte Finish'}
              </span>
            </div>
          ) : (
            <ImageGallery
              colorHex={isApparel ? selectedApparelColor.hex : variant?.colorHex ?? '#1A1A1E'}
              productName={product.name}
              images={galleryImages}
            />
          )}

          {/* Right: Info */}
          <div className="flex flex-col gap-6 md:pt-8">
            <div className="flex justify-between items-start gap-4">
              <div>
                <span className="overline-label block mb-2">{product.categorySlug}</span>
                <h1 className="font-display text-display-md md:text-display-lg font-bold text-bone">
                  {product.name}
                </h1>
                <p className="font-display text-body-lg text-pearl mt-1">{product.tagline}</p>
              </div>
              <button
                onClick={() => toggleWishlist(product.id)}
                className={`p-3 rounded-full border transition-all duration-300 flex-shrink-0 mt-6 ${
                  isWishlisted
                    ? 'bg-ember/20 border-ember text-ember shadow-[0_0_15px_rgba(255,51,51,0.3)]'
                    : 'bg-transparent border-smoke text-ash hover:text-bone hover:border-bone/50'
                }`}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill={isWishlisted ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
              </button>
            </div>

            {/* Price or Coming Soon Banner */}
            {isComingSoon ? (
              <div className="flex items-center gap-3">
                <span className="px-3.5 py-1.5 rounded-full bg-[#1A1A1E] border border-[#ED9518]/40 text-[#ED9518] font-mono text-xs font-bold uppercase tracking-[0.2em] shadow-inner">
                  ✦ COMING SOON · 2026 ROADMAP
                </span>
              </div>
            ) : (
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-display-sm text-bone">
                  {formatPrice(isApparel ? selectedApparelPrice : currentNonApparelPrice)}
                </span>
                <span className="font-mono text-caption text-ash">Incl. taxes</span>
              </div>
            )}

            {/* Apparel Cut & Approved Colors for Apparel, or VariantSelector for Other Products */}
            {isApparel ? (
              <div className="flex flex-col gap-6">
                {/* 1. Tees Types / Garment Cut Grid */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-caption text-ash uppercase tracking-widest font-semibold flex items-center gap-1.5">
                      <span>Apparel Type</span>
                      <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                        {selectedGarment.gsm} GSM {selectedGarment.fabric}
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {APPAREL_LIST.map((apparel) => {
                      const isSelected = selectedGarmentId === apparel.id;
                      return (
                        <button
                          key={apparel.id}
                          type="button"
                          onClick={() => setSelectedGarmentId(apparel.id)}
                          className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all relative ${
                            isSelected
                              ? 'bg-white/10 border-white text-white shadow-lg ring-1 ring-white/40'
                              : 'bg-smoke/10 border-smoke/30 text-pearl hover:bg-smoke/20 hover:border-smoke hover:text-bone'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold uppercase tracking-wider">
                              {apparel.name}
                            </span>
                            <span className="font-mono text-[11px] text-bone font-semibold">
                              ₹{isOneRupeeDesign ? 1 : apparel.basePrice}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-ash">
                            {apparel.fabric} • {apparel.gsm} GSM
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Approved Colors for Selected Apparel Cut */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-caption text-ash uppercase tracking-widest font-semibold">
                      Color — <span className="text-bone font-bold">{selectedApparelColor.name}</span>
                    </span>
                    {clothingDesign?.artworks?.[0]?.colorHint && clothingDesign.artworks[0].colorHint !== 'any' && (
                      <span className="font-mono text-[10px] text-emerald-400">
                        ★ Graphic optimized for {clothingDesign.artworks[0].colorHint}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {selectedGarment.colors.map((color) => {
                      const isSelected = selectedApparelColor.name === color.name;
                      return (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => setSelectedApparelColor(color)}
                          className={`group relative w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                            isSelected
                              ? 'ring-2 ring-cobalt ring-offset-2 ring-offset-charcoal scale-110 shadow-lg'
                              : 'opacity-85 hover:opacity-100 hover:scale-105 border border-smoke/40 hover:border-pearl'
                          }`}
                          style={{
                            backgroundColor: color.hex,
                            border:
                              color.hex === '#FFFFFF'
                                ? '1px solid #444'
                                : '1px solid rgba(255,255,255,0.15)',
                          }}
                          title={color.name}
                          aria-label={color.name}
                        >
                          {isSelected && (
                            <span
                              className={`text-xs font-bold leading-none ${
                                color.hex === '#FFFFFF' || color.hex === '#D4C5B9' || color.hex === '#E5E5E5'
                                  ? 'text-black'
                                  : 'text-white'
                              }`}
                            >
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : isSplitPoster ? (
              /* Clean Split Poster Configuration: ONLY Type + Finish */
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-caption text-ash uppercase tracking-widest font-semibold">
                      Split Type — <span className="text-bone font-bold">{selectedSplitType.label}</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {allowedSplitTypes.map((opt) => {
                      const active = selectedSplitType.id === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedSplitTypeId(opt.id)}
                          className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                            active
                              ? 'bg-cobalt/15 border-cobalt text-white shadow-lg ring-1 ring-cobalt/50'
                              : 'bg-smoke/10 border-smoke/30 text-pearl hover:bg-smoke/20 hover:border-smoke hover:text-bone'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold uppercase tracking-wider">
                              {opt.shortLabel}
                            </span>
                            <span className="font-mono text-xs font-bold text-bone">
                              {formatPrice(opt.mattePrice + (splitFinish === 'gloss' ? SPLIT_GLOSS_SURCHARGE_INR : 0))}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-ash">{opt.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <span className="font-mono text-caption text-ash uppercase tracking-widest font-semibold">
                    Paper Finish —{' '}
                    <span className="text-bone font-bold">
                      {splitFinish === 'gloss' ? 'Gloss Finish' : 'Matte Finish'}
                    </span>
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    {(['matte', 'gloss'] as const).map((f) => {
                      const active = splitFinish === f;
                      const price =
                        selectedSplitType.mattePrice + (f === 'gloss' ? SPLIT_GLOSS_SURCHARGE_INR : 0);
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setSplitFinish(f)}
                          className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                            active
                              ? 'bg-cobalt/15 border-cobalt text-white shadow-lg ring-1 ring-cobalt/50'
                              : 'bg-smoke/10 border-smoke/30 text-pearl hover:bg-smoke/20 hover:border-smoke'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold uppercase">
                              {f === 'gloss' ? 'Gloss Finish' : 'Matte Finish'}
                            </span>
                            <span className="font-mono text-xs font-semibold text-bone">
                              {formatPrice(price)}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-ash">
                            {f === 'gloss'
                              ? `300 GSM Luster (+${formatPrice(SPLIT_GLOSS_SURCHARGE_INR)})`
                              : '300 GSM Smooth Matte'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : isPoster ? (
              /* Dedicated Material & Finish Selector for Posters (Matte, Gloss, Aluminium Sublimation) */
              product.variants.length > 1 && (
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-caption text-ash uppercase tracking-widest font-semibold">
                      Finish & Material —{' '}
                      <span className="text-bone font-bold">
                        {product.variants[selectedVariant]?.name || 'Matte Finish'}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-pearl/70 uppercase tracking-wider">
                      Museum Archival & Rigid Metal
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {product.variants.map((v, idx) => {
                      const isSelected = selectedVariant === idx;
                      const isVarMatte = v.name.toLowerCase().includes('matte');
                      const isVarGloss = v.name.toLowerCase().includes('gloss');
                      const isVarAlum =
                        v.name.toLowerCase().includes('aluminium') ||
                        v.name.toLowerCase().includes('sublimation') ||
                        v.name.toLowerCase().includes('metal');

                      const singlePosterPrice = isSinglePoster
                        ? resolvePosterUnitPrice({
                            sizePrices: product.sizePrices as Record<string, number> | null | undefined,
                            basePrice: product.basePrice,
                            variantPrice: v.price,
                            variantId: v.id,
                            variantName: v.name,
                            size: isAluminium ? undefined : selectedSize,
                            isSinglePoster: true,
                          })
                        : v.price > 0
                          ? v.price
                          : product.basePrice;
                      let finishPriceLabel = formatPrice(singlePosterPrice);
                      let finishDesc = '300 GSM Archival';
                      let icon = '✦';

                      if (isVarMatte) {
                        finishDesc = '300 GSM • Smooth Matte';
                        icon = '✦';
                        if (isSinglePoster && isAluminium) {
                          finishPriceLabel = `From ${formatPrice(singlePosterPrice)}`;
                        }
                      } else if (isVarGloss) {
                        finishDesc = `300 GSM • Gloss (+${formatPrice(POSTER_GLOSS_SURCHARGE_INR)})`;
                        icon = '✧';
                        if (isSinglePoster && isAluminium) {
                          finishPriceLabel = `From ${formatPrice(singlePosterPrice)}`;
                        }
                      } else if (isVarAlum) {
                        finishDesc = 'Rigid Aluminium Sheet';
                        icon = '◆';
                        if (isSelected && selectedSize) {
                          const p = resolvePosterUnitPrice({
                            sizePrices: product.sizePrices as Record<string, number> | null | undefined,
                            basePrice: product.basePrice,
                            variantPrice: v.price,
                            variantId: v.id,
                            variantName: v.name,
                            size: selectedSize,
                            isSinglePoster: true,
                          });
                          finishPriceLabel = formatPrice(p);
                        } else {
                          finishPriceLabel = `From ${formatPrice(640)}`;
                        }
                      }

                      return (
                        <button
                          key={v.id || idx}
                          type="button"
                          onClick={() => setSelectedVariant(idx)}
                          className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all relative ${
                            isSelected
                              ? 'bg-cobalt/15 border-cobalt text-white shadow-lg ring-1 ring-cobalt/50'
                              : 'bg-smoke/10 border-smoke/30 text-pearl hover:bg-smoke/20 hover:border-smoke hover:text-bone'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                              <span className={isSelected ? 'text-cobalt' : 'text-ash'}>
                                {icon}
                              </span>
                              <span>{v.name}</span>
                            </span>
                            {isSelected && (
                              <span className="text-cobalt text-xs font-bold">✓</span>
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <span className="font-mono text-[10px] text-ash line-clamp-1">
                              {finishDesc}
                            </span>
                            <span className="font-mono text-[11px] text-bone font-semibold shrink-0 ml-1">
                              {finishPriceLabel}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
            ) : (
              /* Non-apparel product variant selector */
              product.variants.length > 1 && (
                <VariantSelector
                  variants={product.variants}
                  selectedIndex={selectedVariant}
                  onSelect={setSelectedVariant}
                />
              )
            )}

            {/* Sizes (skipped for Split Posters which use Split Type & Finish only) */}
            {!isComingSoon && availableSizes.length > 0 && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-caption text-ash uppercase tracking-widest font-semibold flex items-center gap-2">
                    <span>
                      Size — <strong className="text-bone">{selectedSize}</strong>
                    </span>
                    {isAluminium && (
                      <span className="text-[10px] text-cobalt font-mono uppercase bg-cobalt/10 px-1.5 py-0.5 rounded border border-cobalt/30">
                        Aluminium Sheet
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setSizeChart(true)}
                      className="font-mono text-[10px] text-pearl uppercase tracking-widest underline underline-offset-4 hover:text-bone transition-colors"
                    >
                      Size Guide
                    </button>
                    {isApparel && (
                      <button
                        type="button"
                        onClick={() => setSizeFinder(true)}
                        className="font-mono text-[10px] text-cobalt uppercase tracking-widest underline underline-offset-4 hover:text-bone transition-colors font-semibold flex items-center gap-1"
                      >
                        <span className="text-xs text-cobalt">✦</span>
                        <span>Find My Size →</span>
                      </button>
                    )}
                  </div>
                </div>
                <SizeSelector
                  sizes={availableSizes}
                  selected={selectedSize}
                  onSelect={setSelectedSize}
                  hideLabel
                />
              </div>
            )}

            {/* Description */}
            <p className="text-pearl text-body-md leading-relaxed border-t border-smoke pt-6">
              {product.description}
            </p>

            {isSplitPoster && (
              <div className="border border-smoke/50 bg-[#121215] rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-cobalt font-bold">
                    Overall Wall Coverage
                  </span>
                  <span className="font-mono text-xs font-bold text-bone">
                    {selectedSplitType.overallSizeIn} ({selectedSplitType.overallSizeCm})
                  </span>
                </div>
                <p className="font-mono text-[11px] text-pearl">
                  {selectedSplitType.panelSizeDetail} · {selectedSplitType.aspectRatioLabel} Aspect
                </p>
              </div>
            )}

            {/* Actions or Coming Soon Notification */}
            {isComingSoon ? (
              <div className="bg-[#121214] border border-[#F5F1EA]/15 rounded-xl p-5 sm:p-6 space-y-4 mt-2 shadow-xl">
                <div className="flex items-center gap-2 text-[#ED9518] font-mono text-xs uppercase tracking-widest font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#ED9518] animate-pulse" />
                  <span>In Active Development • {comingSoonCopy.title}</span>
                </div>
                <p className="font-mono text-xs text-[#F5F1EA]/75 leading-relaxed">
                  {comingSoonCopy.desc}
                </p>
                {notifySubmitted ? (
                  <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg font-mono text-xs text-emerald-400">
                    ✓ You&apos;re on the launch list! We&apos;ll email you when this piece drops.
                  </div>
                ) : (
                  <form
                    onSubmit={handleNotifySubmit}
                    className="flex flex-col sm:flex-row gap-2 pt-1"
                  >
                    <input
                      type="email"
                      value={notifyEmail}
                      onChange={(e) => setNotifyEmail(e.target.value)}
                      placeholder="Enter your email for drop alert..."
                      aria-label="Email for drop alert"
                      required
                      className="flex-1 bg-[#1A1A1E] border border-[#F5F1EA]/15 focus:border-[#0057FF] px-4 py-3 rounded-lg text-xs font-mono text-[#F5F1EA] placeholder-[#F5F1EA]/40 outline-none transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={notifyLoading}
                      className="px-5 py-3 bg-[#0057FF] hover:bg-[#0046CC] disabled:opacity-50 text-[#F5F1EA] font-mono text-xs font-bold uppercase tracking-wider rounded-lg transition-colors whitespace-nowrap shadow-lg shadow-[#0057FF]/20 cursor-pointer"
                    >
                      {notifyLoading ? 'Joining...' : 'Notify Me →'}
                    </button>
                  </form>
                )}
                {notifyError && <p className="font-mono text-xs text-rose-400">{notifyError}</p>}
                <div className="pt-2 border-t border-[#F5F1EA]/10 flex justify-between items-center text-xs font-mono">
                  <Link
                    href={comingSoonCopy.roadmapLink}
                    className="text-[#ED9518] hover:underline uppercase tracking-wider font-semibold"
                  >
                    ← Full {comingSoonCopy.roadmapLabel}
                  </Link>
                  <Link
                    href="/products/all"
                    className="text-[#F5F1EA]/60 hover:text-[#0057FF] uppercase tracking-wider"
                  >
                    Browse Active Drops →
                  </Link>
                </div>
              </div>
            ) : isSplitPoster ? (
              /* Dedicated Split Poster CTA — Launch directly in Split Poster Visualizer (+ AR Room Preview) */
              <div className="flex flex-col gap-3 mt-2">
                <Link
                  href={`/split-poster/?poster=${encodeURIComponent(product.slug || product.id)}&type=${encodeURIComponent(selectedSplitType.id)}&finish=${splitFinish}`}
                  className="w-full py-4 bg-cobalt text-bone font-mono text-caption uppercase tracking-widest hover:bg-cobalt/90 transition-colors font-bold shadow-lg shadow-cobalt/25 flex items-center justify-center gap-2 rounded-lg"
                >
                  <span>✦</span>
                  <span>Open &amp; Preview in Split Visualizer →</span>
                </Link>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full py-3.5 border border-smoke/70 text-pearl font-mono text-caption uppercase tracking-widest hover:border-pearl hover:text-bone hover:bg-white/[0.03] transition-colors rounded-lg"
                >
                  Add to Cart — {formatPrice(currentNonApparelPrice)}
                </button>
              </div>
            ) : isPoster ? (
              /* Dedicated Poster & Split Poster CTA — Direct Add to Cart & Wall Studio */
              <div className="flex flex-col gap-3 mt-2">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full py-4 bg-cobalt text-bone font-mono text-caption uppercase tracking-widest hover:bg-cobalt/90 transition-colors font-bold shadow-lg shadow-cobalt/25 flex items-center justify-center gap-2"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                    <line x1="3" y1="6" x2="21" y2="6"></line>
                    <path d="M16 10a4 4 0 0 1-8 0"></path>
                  </svg>
                  <span>Add to Cart</span>
                </button>

                <Link
                  href={`/wall-studio?theme=${product.tags?.[0] || 'all'}&poster=${product.id}`}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500/15 via-[#3B5EFF]/20 to-amber-500/15 border border-amber-400/40 hover:border-amber-300 text-white font-mono text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all font-bold group"
                >
                  <span className="text-amber-400 text-sm">✦</span>
                  <span>Build A Wall Around This</span>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-3 mt-2">
                <div className="flex flex-col sm:flex-row gap-3">
                  {product.customizable ? (
                    <>
                      {clothingDesign ? (
                        <button
                          type="button"
                          onClick={() => setIsClothingModalOpen(true)}
                          onPointerEnter={prefetchClothingProductModal}
                          onFocus={prefetchClothingProductModal}
                          className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-cobalt text-bone font-mono text-caption uppercase tracking-widest hover:bg-cobalt/90 transition-colors font-bold shadow-lg"
                        >
                          <span className="text-sm text-bone">✦</span>
                          <span>Customize Design</span>
                        </button>
                      ) : isWallStudioLayout ? (
                        <Link
                          href={`/wall-studio?layout=${encodeURIComponent(wallLayoutSlug)}`}
                          className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-cobalt text-bone font-mono text-caption uppercase tracking-widest hover:bg-cobalt/90 transition-colors font-bold"
                        >
                          <span className="text-sm text-bone">✦</span>
                          <span>Open in Wall Studio →</span>
                        </Link>
                      ) : (
                        <Link
                          href={
                            product.categorySlug === 'magazine'
                              ? product.id.startsWith('tpl_')
                                ? `/magazine/content-wizard?template=${encodeURIComponent(product.id)}`
                                : '/magazine'
                              : isApparel
                                ? `/customize/clothing-mockup?garment=${encodeURIComponent(selectedGarment.garment3dId || selectedGarmentId)}&garmentName=${encodeURIComponent(selectedGarment.name)}&color=${encodeURIComponent(selectedApparelColor.hex)}&colorName=${encodeURIComponent(selectedApparelColor.name)}&size=${encodeURIComponent(selectedSize)}&price=${selectedApparelPrice || product.basePrice}&productId=${encodeURIComponent(product.id)}&plain=true`
                                : `/customize/${product.id}`
                          }
                          className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-cobalt text-bone font-mono text-caption uppercase tracking-widest hover:bg-cobalt/90 transition-colors font-bold"
                        >
                          <span className="text-sm text-bone">✦</span>
                          <span>Customize Design</span>
                        </Link>
                      )}
                      <button
                        onClick={handleAddToCart}
                        className="flex-1 py-3.5 border border-smoke/70 text-pearl font-mono text-caption uppercase tracking-widest hover:border-pearl hover:text-bone hover:bg-white/[0.03] transition-colors"
                      >
                        {isPlainApparel ? 'Add to Cart (Plain)' : isWallStudioLayout ? 'Add Complete Wall Set' : 'Add to Cart'}
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={handleAddToCart}
                      className="w-full py-3.5 bg-cobalt text-bone font-mono text-caption uppercase tracking-widest hover:bg-cobalt/90 transition-colors"
                    >
                      Add to Cart
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {!isComingSoon && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 md:mt-24">
          <ProductReviews productId={product.id} />
        </div>
      )}

      {isApparel && (
        <SizeFinderModal
          isOpen={sizeFinder}
          onClose={() => setSizeFinder(false)}
          onSizeSelect={(size) => setSelectedSize(size)}
          availableSizes={availableSizes}
        />
      )}
      <SizeChartModal
        isOpen={sizeChart}
        onClose={() => setSizeChart(false)}
        category={
          isApparel
            ? selectedGarmentId === 'oversized-t-shirt'
              ? 'oversized'
              : selectedGarmentId === 'hoodie'
              ? 'hoodies'
              : 'tees'
            : product.categorySlug
        }
      />
      {isClothingModalOpen && clothingDesign && (
        <ClothingProductModal
          design={clothingDesign}
          onClose={() => setIsClothingModalOpen(false)}
          defaultCategory={selectedGarment.id === 'hoodie' ? 'hoodies' : 'tees'}
          initialGarmentId={selectedGarment.id}
          initialColorHex={selectedApparelColor.hex}
        />
      )}
    </>
  );
}
