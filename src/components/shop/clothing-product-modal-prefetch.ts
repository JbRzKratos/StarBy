'use client';

let studioAssetsPrefetched = false;

const STUDIO_PREFETCH_URLS = [
  import.meta.env.DEV ? '/tools/clothing-mockup/index.html' : '/tools/clothing-mockup/',
  '/tools/clothing-mockup/assets/vendor-three-BZcvvBcs.js',
  '/tools/clothing-mockup/assets/index-DcjLjrEX.js',
  '/3d-assets/environment.hdr?v=opt26',
];

/**
 * Warm the lazy modal chunk and 3D Studio assets without blocking the click.
 * Used by gallery cards and product grids on hover/focus (and once during idle on the gallery).
 */
export function prefetchClothingProductModal(): void {
  void import('./clothing-product-modal').catch(() => {
    // A failed prefetch is harmless; the click still triggers a fresh import.
  });

  if (studioAssetsPrefetched || typeof document === 'undefined') return;
  studioAssetsPrefetched = true;

  for (const href of STUDIO_PREFETCH_URLS) {
    if (document.querySelector(`link[rel="prefetch"][href="${href}"]`)) continue;
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = href;
    if (href.endsWith('.js')) link.as = 'script';
    else if (href.endsWith('/')) link.as = 'document';
    document.head.appendChild(link);
  }
}
