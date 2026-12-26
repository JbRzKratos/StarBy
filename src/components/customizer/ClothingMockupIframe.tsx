import * as React from 'react';
import { api, getAuthToken, getRuntimeApiBase } from '@/lib/api';
import { useCartStore, type CartItem } from '@/lib/stores/cart-store';
import { getArtworkCharge } from '@/lib/garment-pricing';

const STORAGE_KEYS = ['fregoro_curated_placements', 'fregoro_curated_placements_v2'] as const;
const SUPERADMIN_EMAILS = new Set(['gokul30sep@gmail.com']);

export interface ClothingMockupIframeProps {
  productId?: string;
  productName?: string;
  basePrice?: number;
  designId?: string;
  garmentHint?: string;
  isPlain?: boolean;
}

export function ClothingMockupIframe({
  productId,
  productName,
  basePrice,
  designId: propDesignId,
  garmentHint,
  isPlain,
}: ClothingMockupIframeProps = {}) {
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddingToCart, setIsAddingToCart] = React.useState(false);
  const [isDesignerAuthorized, setIsDesignerAuthorized] = React.useState(false);
  const [designerEmail, setDesignerEmail] = React.useState<string | null>(null);
  const [iframeSrc, setIframeSrc] = React.useState<string | null>(null);
  const iframeRef = React.useRef<HTMLIFrameElement>(null);
  const designerAuthRef = React.useRef<{ authorized: boolean; email: string | null }>({
    authorized: false,
    email: null,
  });
  const lastPlacementsRef = React.useRef<{
    placements: Record<string, unknown>;
    designId: string | null;
    garmentId: string | null;
  } | null>(null);

  // Build iframe URL once on client BEFORE mounting the <iframe> so 3D engine boots once with full params
  React.useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (productId && !sp.has('productId')) sp.set('productId', productId);
    if (productName && !sp.has('productName')) sp.set('productName', productName);
    if (basePrice !== undefined && !sp.has('price')) sp.set('price', basePrice.toString());
    if (propDesignId && !sp.has('designId')) sp.set('designId', propDesignId);
    if (garmentHint && !sp.has('garment')) sp.set('garment', garmentHint);
    if (isPlain && !sp.has('plain')) sp.set('plain', 'true');

    sp.delete('designer');
    sp.delete('mode');
    sp.delete('admin');
    sp.delete('designerAuth');

    if (!sp.has('designId') && sp.has('design')) {
      sp.set('designId', sp.get('design') as string);
    }

    // Pass REST API origin when configured or running locally so the embedded
    // 3D studio can reach Hono; otherwise stay same-origin so Pages Functions serve /api/* cleanly.
    const runtimeApiBase = getRuntimeApiBase();
    if (runtimeApiBase && runtimeApiBase !== window.location.origin && !sp.has('apiBase')) {
      sp.set('apiBase', runtimeApiBase);
    }

    const qs = sp.toString();
    const studioBasePath = import.meta.env.DEV
      ? '/tools/clothing-mockup/index.html'
      : '/tools/clothing-mockup/';
    const nextSrc = qs ? `${studioBasePath}?${qs}` : studioBasePath;

    // Mount the 3D iframe immediately so JS chunks, HDR environment, and GLB model
    // download in parallel instead of blocking behind the placement API round-trip.
    setIframeSrc(nextSrc);

    const isAuthedSession = Boolean(getAuthToken());
    const activeDesignId = sp.get('designId');
    const activeGarmentId = sp.get('garment');
    const basePlacementUrl = activeDesignId
      ? `${runtimeApiBase}/api/clothing-designs/save-placement?designId=${encodeURIComponent(activeDesignId)}`
      : `${runtimeApiBase}/api/clothing-designs/save-placement`;
    const placementUrl = isAuthedSession
      ? `${basePlacementUrl}${basePlacementUrl.includes('?') ? '&' : '?'}_t=${Date.now()}`
      : basePlacementUrl;

    const savePlacementsToLocal = (placements: Record<string, unknown>) => {
      try {
        for (const storageKey of STORAGE_KEYS) {
          const raw = window.localStorage.getItem(storageKey) || '{}';
          const existing = JSON.parse(raw);
          window.localStorage.setItem(storageKey, JSON.stringify({ ...existing, ...placements }));
        }
        lastPlacementsRef.current = {
          placements,
          designId: activeDesignId,
          garmentId: activeGarmentId,
        };
        try {
          iframeRef.current?.contentWindow?.postMessage(
            {
              type: 'STARBY_SYNC_PLACEMENTS',
              placements,
              designId: activeDesignId,
              garmentId: activeGarmentId,
            },
            '*',
          );
        } catch {}
      } catch {}
    };

    const loadStaticFallback = async () => {
      try {
        const mod = await import('@/data/clothing-designs/custom-placements.json');
        const all = (mod.default || mod) as Record<string, unknown>;
        if (!activeDesignId) {
          savePlacementsToLocal(all);
          return;
        }
        const prefix = `${activeDesignId}__`;
        const subset: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(all)) {
          if (k.startsWith(prefix)) subset[k] = v;
        }
        savePlacementsToLocal(subset);
      } catch {}
    };

    let active = true;
    fetch(placementUrl, isAuthedSession ? { cache: 'no-store' } : { cache: 'default' })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data) => {
        if (!active) return;
        if (data?.success && data.placements) {
          savePlacementsToLocal(data.placements);
        } else {
          await loadStaticFallback();
        }
      })
      .catch(async () => {
        if (!active) return;
        await loadStaticFallback();
      });

    return () => {
      active = false;
    };
  }, [productId, productName, basePrice, propDesignId, garmentHint, isPlain]);

  // Verify designer authorization from REST auth session
  React.useEffect(() => {
    let mounted = true;
    const checkAuth = async () => {
      const token = getAuthToken();
      if (!token) {
        if (!mounted) return;
        designerAuthRef.current = { authorized: false, email: null };
        setIsDesignerAuthorized(false);
        setDesignerEmail(null);
        return;
      }
      try {
        const res = await api.getMe();
        if (!mounted) return;
        const email = res?.user?.email?.trim().toLowerCase() || null;
        const authorized = Boolean(email && SUPERADMIN_EMAILS.has(email));
        designerAuthRef.current = { authorized, email: authorized ? email : null };
        setIsDesignerAuthorized(authorized);
        setDesignerEmail(authorized ? email : null);
      } catch {
        // Ignore unauthenticated users
      }
    };

    void checkAuth();
    window.addEventListener('fregoro:auth-updated', checkAuth);
    return () => {
      mounted = false;
      window.removeEventListener('fregoro:auth-updated', checkAuth);
    };
  }, []);

  // Push designer auth state whenever auth status or iframe mount changes
  React.useEffect(() => {
    designerAuthRef.current = { authorized: isDesignerAuthorized, email: designerEmail };
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        {
          type: 'STARBY_DESIGNER_AUTH',
          authorized: isDesignerAuthorized,
          email: designerEmail,
        },
        '*',
      );
    } catch {}
  }, [isDesignerAuthorized, designerEmail, iframeSrc]);

  // Fetch live server-persisted placements for this design (or all) and sync both localStorage keys + iframe
  React.useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const designId = sp.get('design') || sp.get('designId');
    const garmentId = sp.get('garment') || sp.get('garmentId');

    const runtimeApiBase = getRuntimeApiBase();
    const url = designId
      ? `${runtimeApiBase}/api/clothing-designs/save-placement?designId=${encodeURIComponent(designId)}&_t=${Date.now()}`
      : `${runtimeApiBase}/api/clothing-designs/save-placement?_t=${Date.now()}`;

    fetch(url, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!data?.success || !data.placements) return;
        try {
          for (const storageKey of STORAGE_KEYS) {
            const raw = window.localStorage.getItem(storageKey) || '{}';
            const existing = JSON.parse(raw);
            const merged = { ...existing, ...data.placements };
            window.localStorage.setItem(storageKey, JSON.stringify(merged));
          }

          iframeRef.current?.contentWindow?.postMessage(
            {
              type: 'STARBY_SYNC_PLACEMENTS',
              placements: data.placements,
              designId,
              garmentId,
            },
            '*',
          );
        } catch {
          // Ignore quota/storage errors
        }
      })
      .catch(() => {});
  }, [iframeSrc]);

  // Body studio state + safety loading clear
  React.useEffect(() => {
    document.body.classList.add('mockup-studio-active');
    window.dispatchEvent(new CustomEvent('clothing-mockup-mounted'));
    // Pre-warm CartDrawer chunk so opening the bag after 3D snapshot capture has zero delay/flash
    void import('@/components/layout/cart-drawer');

    const checkReady = () => {
      try {
        const doc = iframeRef.current?.contentDocument;
        if (doc && (doc.readyState === 'complete' || doc.readyState === 'interactive')) {
          setIsLoading(false);
        }
      } catch {}
    };
    checkReady();
    const interval = setInterval(checkReady, 250);
    const timer = setTimeout(() => setIsLoading(false), 2500);
    return () => {
      clearInterval(interval);
      clearTimeout(timer);
      document.body.classList.remove('mockup-studio-active');
    };
  }, []);

  // Bridge iframe placement saves and add-to-bag messages
  React.useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data && typeof e.data === 'object') {
        setIsLoading(false);
      }

      if (e.data && e.data.type === 'STARBY_REQUEST_DESIGNER_AUTH') {
        try {
          const targetWin = (e.source as Window | null) || iframeRef.current?.contentWindow;
          targetWin?.postMessage(
            {
              type: 'STARBY_DESIGNER_AUTH',
              authorized: designerAuthRef.current.authorized,
              email: designerAuthRef.current.email,
            },
            '*',
          );
        } catch {}
        return;
      }

      if (
        e.data &&
        (e.data.type === 'STARBY_PLACEMENT_SAVED' || e.data.type === 'STARBY_ALL_PLACEMENTS_SAVED')
      ) {
        try {
          const { designId, garmentId, target, artId, placement, layers } = e.data;
          const raw = window.localStorage.getItem(STORAGE_KEYS[0]) || '{}';
          const all = JSON.parse(raw);
          const garmentKey = String(garmentId || 'regular-t-shirt').toLowerCase();

          if (Array.isArray(layers) && layers.length > 0) {
            layers.forEach((layer: Record<string, unknown>) => {
              const layerTarget =
                typeof layer.placementTarget === 'string' ? layer.placementTarget : undefined;
              const layerRegion = typeof layer.regionId === 'string' ? layer.regionId : undefined;
              const layerName = typeof layer.name === 'string' ? layer.name : '';
              const layerId = typeof layer.id === 'string' ? layer.id : '';
              const layerNameLower = layerName.toLowerCase();
              const tgt =
                layerTarget ||
                (layerRegion === 'back' || layerNameLower.includes('back')
                  ? 'back-center'
                  : layerNameLower.includes('right') && layerNameLower.includes('sleeve')
                  ? 'right-sleeve'
                  : layerNameLower.includes('sleeve')
                  ? 'left-sleeve'
                  : 'front-center');
              const artMatch = layerId.match(/art-\d+/i);
              const aId = artMatch ? artMatch[0].toLowerCase() : undefined;
              const isHidden = layer.opacity === 0 || layer.hidden === true;
              const pl = {
                u: typeof layer.u === 'number' ? layer.u : 0.25,
                v: typeof layer.v === 'number' ? layer.v : 0.63,
                uvWidth: typeof layer.uvWidth === 'number' ? layer.uvWidth : 0.26,
                scale: typeof layer.scale === 'number' ? layer.scale : 0.74,
                rotation: typeof layer.rotation === 'number' ? layer.rotation : 0,
                regionId: layerRegion === 'back' || tgt.includes('back') ? 'back' : 'front',
                placementTarget: tgt,
                scalePreset: typeof layer.scalePreset === 'string' ? layer.scalePreset : 'standard',
                hidden: isHidden,
                removed: false,
                opacity: typeof layer.opacity === 'number' ? layer.opacity : isHidden ? 0 : 1.0,
              };
              if (!isHidden) {
                all[`${designId}__${garmentKey}__${tgt}`] = pl;
                all[`${designId}__${garmentKey}__${pl.regionId}`] = pl;
              }
              if (aId) all[`${designId}__${garmentKey}__${aId}`] = pl;
            });
          } else if (placement) {
            if (target) all[`${designId}__${garmentKey}__${target}`] = placement;
            if (artId) all[`${designId}__${garmentKey}__${String(artId).toLowerCase()}`] = placement;
          }

          if (Array.isArray(e.data.removedArtIds)) {
            e.data.removedArtIds.forEach((rId: string) => {
              const rKey = `${designId}__${garmentKey}__${rId.toLowerCase()}`;
              all[rKey] = { ...(all[rKey] || {}), removed: true, hidden: true, opacity: 0 };
            });
          }

          if (Array.isArray(e.data.hiddenArtIds)) {
            e.data.hiddenArtIds.forEach((hId: string) => {
              const hKey = `${designId}__${garmentKey}__${hId.toLowerCase()}`;
              all[hKey] = { ...(all[hKey] || {}), hidden: true, removed: false, opacity: 0 };
            });
          }

          for (const storageKey of STORAGE_KEYS) {
            window.localStorage.setItem(storageKey, JSON.stringify(all));
          }
          window.dispatchEvent(new CustomEvent('starby:placement-saved', { detail: e.data }));

          const sourceWindow = e.source as Window | null;
          const requestId = typeof e.data.requestId === 'string' ? e.data.requestId : undefined;
          const sendResult = (ok: boolean, error?: string | null) => {
            sourceWindow?.postMessage(
              {
                type: 'STARBY_PLACEMENT_SAVE_RESULT',
                requestId,
                designId: e.data.designId,
                garmentId: e.data.garmentId,
                ok,
                error: ok ? null : error,
              },
              '*',
            );
          };

          void (async () => {
            try {
              const headers: Record<string, string> = { 'Content-Type': 'application/json' };
              const token = getAuthToken();
              if (!token) {
                sendResult(false, 'Please sign out and sign in again with your admin account.');
                return;
              }
              headers.Authorization = `Bearer ${token}`;

              const strippedLayers = Array.isArray(e.data.layers)
                ? e.data.layers.map((layer: Record<string, unknown>) => ({
                    id: layer.id,
                    name: layer.name,
                    regionId: layer.regionId,
                    placementTarget: layer.placementTarget,
                    u: layer.u,
                    v: layer.v,
                    uvWidth: layer.uvWidth,
                    uvHeight: layer.uvHeight,
                    scale: layer.scale,
                    rotation: layer.rotation,
                    scalePreset: layer.scalePreset,
                    hidden: layer.hidden,
                    removed: layer.removed,
                    opacity: layer.opacity,
                  }))
                : undefined;

              const res = await fetch(`${getRuntimeApiBase()}/api/clothing-designs/save-placement`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                  designId: e.data.designId,
                  garmentId: e.data.garmentId,
                  target: e.data.target,
                  artId: e.data.artId,
                  placement: e.data.placement,
                  placements: e.data.placements,
                  layers: strippedLayers,
                  removedArtIds: e.data.removedArtIds,
                  hiddenArtIds: e.data.hiddenArtIds,
                }),
              });
              if (!res.ok) {
                const bodyText = await res.text().catch(() => '');
                sendResult(false, bodyText || `HTTP ${res.status}`);
                return;
              }
              const savedJson = await res.json().catch(() => null);
              if (savedJson?.placements && typeof savedJson.placements === 'object') {
                for (const storageKey of STORAGE_KEYS) {
                  try {
                    const prevRaw = window.localStorage.getItem(storageKey) || '{}';
                    const prevObj = JSON.parse(prevRaw);
                    window.localStorage.setItem(
                      storageKey,
                      JSON.stringify({ ...prevObj, ...savedJson.placements }),
                    );
                  } catch {}
                }
                if (lastPlacementsRef.current) {
                  lastPlacementsRef.current = {
                    ...lastPlacementsRef.current,
                    placements: {
                      ...lastPlacementsRef.current.placements,
                      ...savedJson.placements,
                    },
                  };
                }
              }
              sendResult(true);
            } catch (err) {
              sendResult(false, err instanceof Error ? err.message : 'Network error');
            }
          })();
        } catch {
          // Ignore malformed event
        }
      }

      if (e.data && e.data.type === 'ADD_CLOTHING_MOCKUP_TO_CART' && e.data.payload) {
        const payload = e.data.payload;

        const executeAdd = async () => {
          setIsAddingToCart(true);
          try {
            const apiBase = getRuntimeApiBase();
            let resolvedPrice = payload.price;
            if (typeof resolvedPrice !== 'number' || resolvedPrice <= 0) {
              if (payload.designId === 'design-001') {
                resolvedPrice = 1;
              } else {
                try {
                  const checkId = payload.designId || productId || 'clothing-mockup';
                  const priceCtrl = new AbortController();
                  const priceTimer = setTimeout(() => priceCtrl.abort(), 4000);
                  const res = await fetch(
                    `${apiBase}/api/products/prices?id=${encodeURIComponent(checkId)}`,
                    { signal: priceCtrl.signal },
                  );
                  clearTimeout(priceTimer);
                  if (res.ok) {
                    const data = await res.json();
                    if (data.success && typeof data.product?.basePrice === 'number') {
                      resolvedPrice = data.product.basePrice;
                    }
                  }
                } catch {
                  resolvedPrice = basePrice || 639;
                }
              }
            }

            let uploadResult = {
              currentPreviewUrl: payload.currentPreviewUrl || null,
              frontPreviewUrl: payload.frontPreviewUrl || null,
              backPreviewUrl: payload.backPreviewUrl || null,
              leftSleevePreviewUrl: payload.leftSleevePreviewUrl || null,
              rightSleevePreviewUrl: payload.rightSleevePreviewUrl || null,
              previewFileUrl:
                payload.currentPreviewUrl ||
                payload.frontPreviewUrl ||
                payload.previewFileUrl ||
                null,
              frontDesignFileUrl: payload.frontDesignFileUrl || null,
              backDesignFileUrl: payload.backDesignFileUrl || null,
              leftSleeveDesignFileUrl: payload.leftSleeveDesignFileUrl || null,
              rightSleeveDesignFileUrl: payload.rightSleeveDesignFileUrl || null,
              designFileUrl: payload.designFileUrl || payload.frontDesignFileUrl || null,
              uploadedArtworks: payload.uploadedArtworks || [],
            };

            try {
              const controller = new AbortController();
              const timeoutId = setTimeout(() => controller.abort(), 15000);
              const uploadRes = await fetch(`${apiBase}/api/customizer/upload`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  currentSnapshot: payload.currentPreviewUrl,
                  frontSnapshot: payload.frontPreviewUrl,
                  backSnapshot: payload.backPreviewUrl,
                  leftSleeveSnapshot: payload.leftSleevePreviewUrl,
                  rightSleeveSnapshot: payload.rightSleevePreviewUrl,
                  uploadedArtworks: payload.uploadedArtworks || [],
                  garmentId: payload.garmentId || 'tee',
                }),
                signal: controller.signal,
              });
              clearTimeout(timeoutId);

              if (uploadRes.ok) {
                const uploadJson = await uploadRes.json();
                if (uploadJson.success) {
                  uploadResult = {
                    currentPreviewUrl:
                      uploadJson.currentPreviewUrl || uploadResult.currentPreviewUrl,
                    frontPreviewUrl: uploadJson.frontPreviewUrl || uploadResult.frontPreviewUrl,
                    backPreviewUrl: uploadJson.backPreviewUrl || uploadResult.backPreviewUrl,
                    leftSleevePreviewUrl:
                      uploadJson.leftSleevePreviewUrl || uploadResult.leftSleevePreviewUrl,
                    rightSleevePreviewUrl:
                      uploadJson.rightSleevePreviewUrl || uploadResult.rightSleevePreviewUrl,
                    previewFileUrl: uploadJson.previewFileUrl || uploadResult.previewFileUrl,
                    frontDesignFileUrl:
                      uploadJson.frontDesignFileUrl || uploadResult.frontDesignFileUrl,
                    backDesignFileUrl:
                      uploadJson.backDesignFileUrl || uploadResult.backDesignFileUrl,
                    leftSleeveDesignFileUrl:
                      uploadJson.leftSleeveDesignFileUrl || uploadResult.leftSleeveDesignFileUrl,
                    rightSleeveDesignFileUrl:
                      uploadJson.rightSleeveDesignFileUrl || uploadResult.rightSleeveDesignFileUrl,
                    designFileUrl: uploadJson.designFileUrl || uploadResult.designFileUrl,
                    uploadedArtworks:
                      uploadJson.uploadedArtworks || uploadResult.uploadedArtworks,
                  };
                }
              }
            } catch (uploadErr) {
              console.warn('[ClothingMockupIframe] Upload error or timeout (using fallback):', uploadErr);
            }

            const garmentKey = String(payload.garmentId || '').toLowerCase();
            const mockupFamily = garmentKey.includes('hoodie')
              ? 'hoodie'
              : garmentKey.includes('oversized')
                ? 'oversized-tee'
                : 'tee';
            const rawColor = String(
              payload.garmentColor || payload.colorName || payload.colorHex || 'white',
            );
            const colorValue = rawColor.toLowerCase().replace('#', '');
            const isDarkGarment =
              colorValue.length === 6
                ? parseInt(colorValue.slice(0, 2), 16) * 0.299 +
                    parseInt(colorValue.slice(2, 4), 16) * 0.587 +
                    parseInt(colorValue.slice(4, 6), 16) * 0.114 <
                  128
                : /black|navy|charcoal|maroon|brown|grey|gray/.test(colorValue);
            const fallbackMockup = `/images/mockups/${mockupFamily}-${
              isDarkGarment ? 'black' : 'white'
            }-front.webp`;

            const safeImage =
              uploadResult.currentPreviewUrl ||
              uploadResult.frontPreviewUrl ||
              uploadResult.previewFileUrl ||
              fallbackMockup;

            const customArtworkCount =
              typeof payload.customArtworkCount === 'number'
                ? payload.customArtworkCount
                : Array.isArray(uploadResult.uploadedArtworks)
                  ? uploadResult.uploadedArtworks.length
                  : Array.isArray(payload.layers)
                    ? payload.layers.length
                    : 0;
            const isCuratedPayload = Boolean(payload.designId && !payload.plain);
            const customPrintFee =
              typeof payload.customPrintFee === 'number'
                ? payload.customPrintFee
                : getArtworkCharge(payload.garmentId, customArtworkCount, {
                    curated: isCuratedPayload,
                  });
            const finalResolvedPrice =
              typeof resolvedPrice === 'number' && resolvedPrice > 0
                ? resolvedPrice
                : (basePrice || 639) + customPrintFee;
            const itemBasePrice =
              typeof payload.basePrice === 'number'
                ? payload.basePrice
                : Math.max(1, finalResolvedPrice - customPrintFee);

            const isCustomUpload = !payload.designId || Boolean(payload.plain);
            const itemDisplayName = isCustomUpload
              ? `Custom ${payload.garmentName || 'Garment'}${customArtworkCount > 0 ? ` (${customArtworkCount} Print${customArtworkCount === 1 ? '' : 's'})` : ''}`
              : payload.designName || productName || `Custom ${payload.garmentName || 'Garment'}`;

            const cartItem: CartItem = {
              productId: payload.productId || payload.designId || productId || 'clothing-mockup',
              variantId: `mockup-3d-${payload.garmentId || 'tee'}-${rawColor.replace(/[^a-z0-9]/gi, '')}-${payload.size || 'L'}`,
              name: itemDisplayName,
              variant: `${rawColor || 'Custom'} / ${payload.size || 'L'}`,
              quantity: Number(payload.quantity || 1),
              price: finalResolvedPrice,
              size: payload.size || 'L',
              image: safeImage,
              customization: {
                garment: payload.garmentName,
                garmentId: payload.garmentId,
                color: rawColor,
                frontDesignFileUrl: uploadResult.frontDesignFileUrl,
                backDesignFileUrl: uploadResult.backDesignFileUrl,
                leftSleeveDesignFileUrl: uploadResult.leftSleeveDesignFileUrl,
                rightSleeveDesignFileUrl: uploadResult.rightSleeveDesignFileUrl,
                designFileUrl: uploadResult.designFileUrl,
                currentPreviewFileUrl: uploadResult.currentPreviewUrl,
                frontPreviewFileUrl: uploadResult.frontPreviewUrl,
                backPreviewFileUrl: uploadResult.backPreviewUrl,
                leftSleevePreviewFileUrl: uploadResult.leftSleevePreviewUrl,
                rightSleevePreviewFileUrl: uploadResult.rightSleevePreviewUrl,
                previewFileUrl: uploadResult.previewFileUrl,
                printPosition: 'Custom 3D Studio Mockup',
                printInstructions: payload.printInstructions || 'Custom 3D Studio Placement',
                customerNotes: payload.customerNotes || payload.printInstructions || null,
                designId: payload.designId || null,
                uploadedArtworks: uploadResult.uploadedArtworks,
                customArtworkCount,
                customPrintFee,
                basePrice: itemBasePrice,
                isPlain: isCustomUpload,
                is3dMockup: true,
                mode: '3d',
              },
            };

            try {
              useCartStore.getState().addItem(cartItem);
            } catch (storageErr) {
              console.warn('[ClothingMockupIframe] Quota fallback:', storageErr);
              const cleanItem: CartItem = {
                ...cartItem,
                image:
                  cartItem.image && cartItem.image.startsWith('data:')
                    ? fallbackMockup
                    : cartItem.image,
                customization: cartItem.customization
                  ? {
                      ...cartItem.customization,
                      currentPreviewFileUrl: cartItem.customization.currentPreviewFileUrl?.startsWith('data:')
                        ? null
                        : cartItem.customization.currentPreviewFileUrl,
                      frontPreviewFileUrl: cartItem.customization.frontPreviewFileUrl?.startsWith('data:')
                        ? null
                        : cartItem.customization.frontPreviewFileUrl,
                      backPreviewFileUrl: cartItem.customization.backPreviewFileUrl?.startsWith('data:')
                        ? null
                        : cartItem.customization.backPreviewFileUrl,
                      leftSleevePreviewFileUrl: cartItem.customization.leftSleevePreviewFileUrl?.startsWith('data:')
                        ? null
                        : cartItem.customization.leftSleevePreviewFileUrl,
                      rightSleevePreviewFileUrl: cartItem.customization.rightSleevePreviewFileUrl?.startsWith('data:')
                        ? null
                        : cartItem.customization.rightSleevePreviewFileUrl,
                      previewFileUrl: cartItem.customization.previewFileUrl?.startsWith('data:')
                        ? null
                        : cartItem.customization.previewFileUrl,
                      designFileUrl: cartItem.customization.designFileUrl?.startsWith('data:')
                        ? null
                        : cartItem.customization.designFileUrl,
                      frontDesignFileUrl: cartItem.customization.frontDesignFileUrl?.startsWith('data:')
                        ? null
                        : cartItem.customization.frontDesignFileUrl,
                      backDesignFileUrl: cartItem.customization.backDesignFileUrl?.startsWith('data:')
                        ? null
                        : cartItem.customization.backDesignFileUrl,
                      leftSleeveDesignFileUrl: cartItem.customization.leftSleeveDesignFileUrl?.startsWith('data:')
                        ? null
                        : cartItem.customization.leftSleeveDesignFileUrl,
                      rightSleeveDesignFileUrl: cartItem.customization.rightSleeveDesignFileUrl?.startsWith('data:')
                        ? null
                        : cartItem.customization.rightSleeveDesignFileUrl,
                    }
                  : null,
              };
              useCartStore.getState().addItem(cleanItem);
            }

            void api
              .saveDesign({
                title: itemDisplayName,
                productId: payload.designId || 'clothing-mockup',
                garmentType: payload.garmentId || 'regular-t-shirt',
                previewUrl: safeImage,
                configData: {
                  colorName: rawColor,
                  size: payload.size,
                  garmentId: payload.garmentId,
                },
              })
              .catch(() => {});

            useCartStore.getState().setCartOpen(true);
            // Keep saving overlay underneath CartDrawer briefly while CartDrawer mounts/fades in
            // so the user never sees a sudden flash back to the raw 3D studio before the bag appears.
            await new Promise((resolve) => window.setTimeout(resolve, 350));
          } catch (err) {
            console.error('[ClothingMockupIframe] Failed to add item to bag:', err);
          } finally {
            setIsAddingToCart(false);
          }
        };

        void executeAdd();
      }
    };

    const handleCustomEvent = (e: Event) => {
      const customEvt = e as CustomEvent;
      if (customEvt.detail) {
        handleMessage({
          data: { type: 'ADD_CLOTHING_MOCKUP_TO_CART', payload: customEvt.detail },
        } as MessageEvent);
      }
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('ADD_CLOTHING_MOCKUP_TO_CART', handleCustomEvent);
    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('ADD_CLOTHING_MOCKUP_TO_CART', handleCustomEvent);
    };
  }, [productId, productName, basePrice]);

  const handleIframeLoad = () => {
    setIsLoading(false);
    try {
      const win = iframeRef.current?.contentWindow;
      if (win) {
        win.postMessage(
          {
            type: 'STARBY_DESIGNER_AUTH',
            authorized: designerAuthRef.current.authorized,
            email: designerAuthRef.current.email,
          },
          '*',
        );
        if (lastPlacementsRef.current) {
          win.postMessage(
            {
              type: 'STARBY_SYNC_PLACEMENTS',
              ...lastPlacementsRef.current,
            },
            '*',
          );
        }
        (win as Window & { __parentCursorBridgeActive?: boolean }).__parentCursorBridgeActive =
          true;
      }
    } catch {}
  };

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#0c0e12]">
      {isLoading && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-[#0c0e12]"
          aria-live="polite"
          aria-label="Loading Mockup Studio"
        >
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 rounded-full border-2 border-[#F5F1EA]/10" />
            <div className="absolute inset-0 rounded-full border-2 border-t-[#3B5EFF] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
          </div>
          <div className="flex flex-col items-center gap-1 text-center">
            <p className="text-sm font-semibold tracking-wider text-[#F5F1EA]/80 uppercase font-mono">
              Loading Mockup Studio
            </p>
            <p className="text-xs text-[#F5F1EA]/30 font-mono">Initializing 3D engine…</p>
          </div>
          <div className="w-48 h-1 rounded-full bg-[#1f2530] overflow-hidden">
            <div className="h-full bg-[#3B5EFF]/60 rounded-full animate-pulse w-3/5" />
          </div>
        </div>
      )}

      {isAddingToCart && (
        <div
          className="fixed inset-0 z-[99980] flex flex-col items-center justify-center gap-4 bg-[#0c0e12]/90 backdrop-blur-md"
          aria-live="assertive"
          aria-label="Saving design and adding to bag"
        >
          <div className="w-12 h-12 rounded-full border-2 border-[#3B5EFF]/20 border-t-[#3B5EFF] animate-spin" />
          <div className="flex flex-col items-center gap-1.5 text-center px-4">
            <p className="text-sm font-bold tracking-wider text-[#F5F1EA] uppercase font-mono">
              Adding Custom 3D Garment to Bag
            </p>
            <p className="text-xs text-[#9E9EA7] font-mono">
              Rendering 3D proofs &amp; securing original artwork files…
            </p>
          </div>
        </div>
      )}

      {iframeSrc && (
        <iframe
          ref={iframeRef}
          src={iframeSrc}
          onLoad={handleIframeLoad}
          className="w-full h-full border-none block"
          allow="fullscreen"
          title="Fregoro Mockup Studio — Design your garment"
        />
      )}
    </div>
  );
}
