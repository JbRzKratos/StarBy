import type { Product } from '@/data/products';
import { getR2AssetUrl } from '@/lib/r2-public';

export function getCategoryFallbackImage(product: Product): string {
  const cat = (product.categorySlug || '').toLowerCase();
  if (cat === 'split-posters' || product.tags?.includes('split-posters')) {
    return getR2AssetUrl(`posters/${product.slug || 'stepped-3-split-poster'}.webp`);
  }
  if (cat === 'magazine') {
    return getR2AssetUrl('templates/canva/fashion-1/thumbnail.webp');
  }
  if (cat === 'wall-studio') {
    return getR2AssetUrl(
      'posters/Fregoro_Studios_Extend_the_existing_background_into_the_empty_3d45351d-0d64-4e6c-91eb-a97f774dea00_2.webp',
    );
  }
  if (cat === 'posters') {
    return getR2AssetUrl(
      'posters/Fregoro_Studios_Batman_standing_on_Gothams_highest_rooftop_duri_33c23a87-b982-4d38-a47f-af0c820e944e.webp',
    );
  }
  return getR2AssetUrl('images/placeholder.webp');
}

export function getProductHref(product: Pick<Product, 'id' | 'slug' | 'categorySlug'>): string {
  const cat = (product.categorySlug || '').toLowerCase();
  if (cat === 'magazine') {
    if (product.id?.startsWith('tpl_')) {
      return `/magazine/?template=${encodeURIComponent(product.id)}`;
    }
    return '/magazine/';
  }
  if (cat === 'skins') {
    return '/products/skins';
  }
  if (cat === 'split-posters') {
    return `/split-poster/?poster=${encodeURIComponent(product.slug || product.id)}`;
  }
  return `/products/${product.categorySlug}/${product.slug || product.id}`;
}
