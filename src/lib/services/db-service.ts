import { products, type Product } from '@/data/products';

export async function getLiveProducts(): Promise<Product[]> {
  return products;
}

export const getProductsFromDB = getLiveProducts;
