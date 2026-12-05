import categoriesJson from './categories.json';
import type { Product } from './products';

export interface Category {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
  comingSoon?: boolean;
  bentoSize?: string;
}

export const categories: Category[] = categoriesJson as unknown as Category[];

export const COMING_SOON_CATEGORIES = new Set([
  'mugs-cups',
  'accessories',
  'stationery',
  'skins',
  'frames',
  'laptop-sleeves',
  'totebags',
]);

export function isCategoryComingSoon(slug?: string): boolean {
  if (!slug) return false;
  return COMING_SOON_CATEGORIES.has(slug.toLowerCase());
}

export function isProductComingSoon(product: Pick<Product, 'comingSoon' | 'categorySlug'>): boolean {
  return Boolean(product.comingSoon) || isCategoryComingSoon(product.categorySlug);
}

export function getFeaturedCategories(): Category[] {
  return categories.slice(0, 8);
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}
