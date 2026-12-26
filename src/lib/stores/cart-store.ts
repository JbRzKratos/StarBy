import { create } from 'zustand';
import { devtools, persist, createJSONStorage } from 'zustand/middleware';
import { api, openOverlay, resolveMediaUrl } from '@/lib/api';
import { isEditionStockId } from '@/lib/limited-edition/shared';
import { fetchLivePrices } from '@/lib/live-catalog';
import {
  getArtworkCharge,
  getGarmentSizePrice,
  PLAIN_PRODUCT_TO_GARMENT,
} from '@/lib/config/garment-pricing';
import { resolvePosterUnitPrice } from '@/lib/poster-pricing';
import {
  findMatchingSplitVariantPrice,
  getSplitTypeOption,
  inferSplitTypeId,
  resolveSplitPosterUnitPrice,
} from '@/lib/split-poster-pricing';
import { WALL_CUSTOM_UPLOAD_FEE } from '@/lib/wall-studio/pricing-constants';

export interface CartCustomization {
  color?: string;
  text?: string;
  textFont?: string;
  imageUrl?: string | null;
  thumbnail?: string | null;
  designId?: string | null;
  designFileUrl?: string | null;
  previewFileUrl?: string | null;
  currentPreviewFileUrl?: string | null;
  frontDesignFileUrl?: string | null;
  frontPreviewFileUrl?: string | null;
  backDesignFileUrl?: string | null;
  backPreviewFileUrl?: string | null;
  leftSleeveDesignFileUrl?: string | null;
  leftSleevePreviewFileUrl?: string | null;
  rightSleeveDesignFileUrl?: string | null;
  rightSleevePreviewFileUrl?: string | null;
  printPosition?: string | null;
  printInstructions?: string | null;
  printPdfUrl?: string | null;
  garmentId?: string | null;
  layers?: unknown[];
  apparelId?: string;
  apparelName?: string;
  colorHex?: string;
  gsm?: number | string;
  fabric?: string;
  isSplitPoster?: boolean;
  isSinglePoster?: boolean;
  posterSlug?: string | null;
  posterName?: string | null;
  splitTypeId?: string | null;
  overallSizeIn?: string | null;
  overallSizeCm?: string | null;
  panelSizeDetail?: string | null;
  finish?: string;
  layoutStyle?: string;
  orientation?: string;
  panelCount?: number;
  gridConfig?: unknown;
  uploadedImage?: string | null;
  magazineId?: string | undefined;
  magazineTitle?: string | undefined;
  templateId?: string | undefined;
  pageCount?: number | undefined;
  coverFinish?: string | undefined;
  paperWeight?: string | undefined;
  bindingType?: string | undefined;
  binding?: string | undefined;
  pdfType?: string | undefined;
  fileName?: string | undefined;
  fileSizeMb?: number | undefined;
  document?: unknown;
  pagesData?: unknown[];
  isWallProduct?: boolean | undefined;
  wallConfigurationId?: string | undefined;
  layoutName?: string | undefined;
  layoutSlug?: string | undefined;
  layoutId?: string | undefined;
  layoutVersion?: number | undefined;
  wallWidthMm?: number | undefined;
  wallHeightMm?: number | undefined;
  physicalPrintCount?: number | undefined;
  logicalArtworkCount?: number | undefined;
  coverageLabel?: string | undefined;
  customUploadCount?: number | undefined;
  customUploadSurcharge?: number | undefined;
  sizeBreakdown?: unknown;
  slots?: unknown;
  selections?: unknown;
  splitGroups?: unknown;
  previewUrl?: string | null;
  frameMaterial?: string | undefined;
  finishType?: string | undefined;
  slotsData?: unknown;
  garment?: string;
  uploadedArtworks?: Array<{ name?: string; url?: string; side?: string }>;
  customArtworkCount?: number;
  customPrintFee?: number;
  basePrice?: number;
  isPlain?: boolean;
  is3dMockup?: boolean;
  mode?: string;
  customerNotes?: string | null;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
  price: number;
  size?: string;
  name?: string;
  variant?: string;
  image?: string;
  customization: CartCustomization | null;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
}

interface CartActions {
  addItem: (item: CartItem) => void;
  removeItem: (productId: string, variantId: string, size?: string) => void;
  updateQuantity: (productId: string, variantId: string, quantity: number, size?: string) => void;
  clearCart: () => void;
  toggleCart: () => void;
  setCartOpen: (open: boolean) => void;
  syncPrices: () => Promise<void>;
  totalItems: () => number;
  totalPrice: () => number;
}

function cartLineIdentity(item: CartItem): string {
  const c = item.customization;
  if (!c) return '';
  return String(
    c.designId ||
      c.magazineId ||
      c.printPdfUrl ||
      c.magazineTitle ||
      c.currentPreviewFileUrl ||
      c.frontDesignFileUrl ||
      '',
  );
}

function isSameCartLine(left: CartItem, right: CartItem): boolean {
  return (
    left.productId === right.productId &&
    left.variantId === right.variantId &&
    left.size === right.size &&
    cartLineIdentity(left) === cartLineIdentity(right)
  );
}

export const useCartStore = create<CartState & CartActions>()(
  devtools(
    persist(
      (set, get) => ({
        items: [],
        isOpen: false,

        addItem: (item) => {
          set((state) => {
            const existing = state.items.find((i) => isSameCartLine(i, item));
            if (existing) {
              return {
                items: state.items.map((i) =>
                  isSameCartLine(i, item)
                    ? { ...(isEditionStockId(i.variantId) ? item : i), quantity: i.quantity + item.quantity }
                    : i,
                ),
              };
            }
            return { items: [...state.items, item] };
          });

          // Persist to Bun/Hono REST API backend asynchronously
          void api
            .addToCart({
              productId: item.productId,
              productSlug: (item.customization?.layoutSlug as string) || item.productId,
              productName: item.name || item.productId,
              variantId: item.variantId,
              variantName: item.variant || 'Standard',
              size: item.size || 'Standard',
              unitPrice: Math.max(1, Math.round(item.price || 0)),
              quantity: Math.max(1, Math.round(item.quantity || 1)),
              imageUrl: resolveMediaUrl(item.image || ''),
              customization: (item.customization || null) as Record<string, unknown> | null,
            })
            .catch(() => {});
        },

        removeItem: (productId, variantId, size) =>
          set((state) => ({
            items: state.items.filter(
              (i) => !(i.productId === productId && i.variantId === variantId && i.size === size),
            ),
          })),

        updateQuantity: (productId, variantId, quantity, size) =>
          set((state) => ({
            items: state.items.map((i) =>
              i.productId === productId && i.variantId === variantId && i.size === size
                ? { ...i, quantity }
                : i,
            ),
          })),

        clearCart: () => {
          set({ items: [] });
          void api.clearCart().catch(() => {});
        },

        toggleCart: () => {
          const next = !get().isOpen;
          if (next) void get().syncPrices();
          set({ isOpen: next });
          if (next) openOverlay('cart');
        },

        setCartOpen: (open) => {
          if (open) void get().syncPrices();
          set({ isOpen: open });
          if (open) openOverlay('cart');
        },

        syncPrices: async () => {
          const items = get().items;
          if (items.length === 0) return;

          try {
            const data = (await fetchLivePrices()) as Record<string, any> | null;
            if (!data?.products) return;

            set((state) => ({
              items: state.items.map((item) => {
                const liveName =
                  typeof data.names?.[item.productId] === 'string' &&
                  data.names[item.productId].trim() &&
                  !(item.name || '').startsWith('Custom ') &&
                  item.productId !== 'wall-studio-custom'
                    ? data.names[item.productId].trim()
                    : item.name;

                const garmentKey =
                  item.customization?.garmentId ||
                  PLAIN_PRODUCT_TO_GARMENT[item.productId];
                if (garmentKey && !item.productId.startsWith('design-')) {
                  const base = getGarmentSizePrice(garmentKey, item.size, data.garments);
                  const layersCount = Array.isArray(item.customization?.layers)
                    ? item.customization.layers.length
                    : typeof item.customization?.customArtworkCount === 'number'
                      ? item.customization.customArtworkCount
                      : 0;
                  const curated = Boolean(
                    item.customization?.designId && !item.customization?.isPlain,
                  );
                  return {
                    ...item,
                    name: liveName,
                    price: base + getArtworkCharge(garmentKey, layersCount, { curated }),
                  };
                }

                if (item.productId.startsWith('design-') && garmentKey) {
                  const rawDesignPrice =
                    (item.size && typeof data.sizes?.[item.productId]?.[item.size] === 'number'
                      ? (data.sizes[item.productId][item.size] as number)
                      : undefined) ??
                    (typeof data.products[item.productId] === 'number'
                      ? (data.products[item.productId] as number)
                      : 0);
                  if (rawDesignPrice === 1) {
                    return { ...item, name: liveName, price: 1 };
                  }
                  const garmentBase = getGarmentSizePrice(garmentKey, item.size, data.garments);
                  const layersCount = Array.isArray(item.customization?.layers)
                    ? item.customization.layers.length
                    : typeof item.customization?.customArtworkCount === 'number'
                      ? item.customization.customArtworkCount
                      : 0;
                  const artworkFee = getArtworkCharge(garmentKey, layersCount, { curated: true });
                  return {
                    ...item,
                    name: liveName,
                    price: Math.max(rawDesignPrice || 0, garmentBase) + artworkFee,
                  };
                }

                const variantList = Array.isArray(data.variants?.[item.productId])
                  ? (data.variants[item.productId] as Array<{ id?: string; size?: string; color?: string; price?: number }>)
                  : [];
                const matchedVariant = variantList.find(
                  (v) =>
                    (item.variant && (v.id === item.variant || v.color === item.variant)) ||
                    (item.size && v.size === item.size),
                );
                const sizeOverride =
                  item.size && typeof data.sizes?.[item.productId]?.[item.size] === 'number'
                    ? (data.sizes[item.productId][item.size] as number)
                    : undefined;
                const variantPrice =
                  typeof matchedVariant?.price === 'number' && matchedVariant.price > 0
                    ? matchedVariant.price
                    : undefined;
                const baseLivePrice =
                  sizeOverride ??
                  variantPrice ??
                  (typeof data.products[item.productId] === 'number'
                    ? (data.products[item.productId] as number)
                    : undefined);

                if (
                  item.customization?.isSplitPoster ||
                  item.productId.startsWith('split_') ||
                  item.productId.startsWith('prod_split_')
                ) {
                  const grid = item.customization?.gridConfig as
                    | { cols?: number; rows?: number }
                    | undefined;
                  const resolvedTypeId = inferSplitTypeId({
                    splitTypeId: item.customization?.splitTypeId,
                    layoutStyle: item.customization?.layoutStyle,
                    orientation: item.customization?.orientation,
                    panelCount: item.customization?.panelCount,
                    cols: grid?.cols,
                    rows: grid?.rows,
                    productId: item.productId,
                    productSlug: item.customization?.posterSlug,
                  });
                  const finishHint = item.customization?.finish || item.variant;
                  const splitVariantPrice = findMatchingSplitVariantPrice(
                    variantList,
                    resolvedTypeId,
                    finishHint,
                    item.variantId,
                  );
                  const resolvedSplitPrice = resolveSplitPosterUnitPrice({
                    splitTypeId: resolvedTypeId,
                    layoutStyle: item.customization?.layoutStyle,
                    orientation: item.customization?.orientation,
                    panelCount: item.customization?.panelCount,
                    cols: grid?.cols,
                    rows: grid?.rows,
                    finish: item.customization?.finish,
                    variantId: item.variantId,
                    variantName: item.variant,
                    productId: item.productId,
                    variantPrice: splitVariantPrice,
                    adminBasePrice:
                      typeof data.products[item.productId] === 'number'
                        ? (data.products[item.productId] as number)
                        : undefined,
                  });
                  const typeLabel = getSplitTypeOption(resolvedTypeId)?.shortLabel;
                  const syncedSplitName =
                    !item.customization?.uploadedImage &&
                    typeof data.names?.[item.productId] === 'string' &&
                    typeLabel
                      ? `${data.names[item.productId]} — ${typeLabel}`
                      : item.name || liveName;
                  return {
                    ...item,
                    name: syncedSplitName,
                    price: resolvedSplitPrice,
                  };
                }

                if (
                  item.productId.startsWith('poster_') ||
                  item.customization?.isSinglePoster
                ) {
                  const resolvedPosterPrice = resolvePosterUnitPrice({
                    sizePrices: data.sizes?.[item.productId],
                    basePrice:
                      typeof data.products[item.productId] === 'number'
                        ? (data.products[item.productId] as number)
                        : undefined,
                    variantPrice,
                    variantId: item.variantId,
                    variantName: item.variant,
                    size: item.size,
                    isSinglePoster: true,
                  });
                  return { ...item, name: liveName, price: resolvedPosterPrice };
                }

                if (
                  Boolean(item.customization?.isWallProduct) ||
                  item.productId.startsWith('wall_') ||
                  item.productId.startsWith('prebuilt_')
                ) {
                  const custObj = (item.customization || {}) as Record<string, unknown>;
                  const layoutSlug =
                    typeof custObj.layoutSlug === 'string' ? custObj.layoutSlug : '';
                  const layoutId = typeof custObj.layoutId === 'string' ? custObj.layoutId : '';
                  const liveWallBase =
                    (layoutSlug && typeof data.wallLayouts?.[layoutSlug] === 'number'
                      ? (data.wallLayouts[layoutSlug] as number)
                      : undefined) ??
                    (layoutId && typeof data.wallLayouts?.[layoutId] === 'number'
                      ? (data.wallLayouts[layoutId] as number)
                      : undefined) ??
                    (typeof data.products[item.productId] === 'number'
                      ? (data.products[item.productId] as number)
                      : undefined);
                  if (typeof liveWallBase === 'number' && liveWallBase > 0) {
                    const uploadCount =
                      typeof custObj.customUploadCount === 'number'
                        ? Math.max(0, Math.round(custObj.customUploadCount))
                        : 0;
                    const uploadSurcharge =
                      uploadCount > 0
                        ? uploadCount * WALL_CUSTOM_UPLOAD_FEE
                        : typeof custObj.customUploadSurcharge === 'number'
                          ? Math.max(0, Math.round(custObj.customUploadSurcharge))
                          : 0;
                    return { ...item, name: liveName, price: liveWallBase + uploadSurcharge };
                  }
                }

                if (typeof baseLivePrice === 'number' && baseLivePrice > 0) {
                  // Preserve explicit finish/frame surcharges encoded on customized items without overwriting blindly
                  const extraFee =
                    item.customization && typeof (item.customization as Record<string, unknown>).finishSurcharge === 'number'
                      ? Number((item.customization as Record<string, unknown>).finishSurcharge)
                      : 0;
                  if (!item.customization || extraFee > 0 || item.productId.startsWith('design-')) {
                    return { ...item, name: liveName, price: baseLivePrice + extraFee };
                  }
                }
                if (liveName !== item.name) {
                  return { ...item, name: liveName };
                }
                return item;
              }),
            }));
          } catch {}
        },

        totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
        totalPrice: () => get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      }),
      {
        name: 'starby-cart-storage',
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({ items: state.items }),
      },
    ),
    { name: 'CartStore', enabled: import.meta.env.DEV },
  ),
);
