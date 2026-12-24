'use client';

import { useEffect, useState } from 'react';
import { useDevice } from '@/lib/providers/device-provider';
import { ShopDesktop } from './shop.desktop';
import { ShopMobile } from './shop.mobile';
import type { Product } from '@/data/products';
import type { CatalogDesignEntry } from '@/lib/clothing-designs/catalog-page';
import { useLiveProducts } from '@/lib/live-catalog';

export function ShopClient({
  category,
  products: initialProducts,
  initialDesigns,
  initialTotal,
  initialTotalPages,
  shopTabs,
}: {
  category: string;
  products: Product[];
  initialDesigns?: CatalogDesignEntry[];
  initialTotal?: number;
  initialTotalPages?: number;
  shopTabs?: { id: string; label: string }[];
}) {
  const products = useLiveProducts(initialProducts, {
    includeNewFromCategory: category !== 'all' ? category : undefined,
  });
  const device = useDevice();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Server render keeps both trees so the first paint is correct at every width.
  // Once hydrated we keep only the active variant, removing the duplicate DOM,
  // state and scroll/animation work for the rest of the session.
  if (!mounted) {
    return (
      <>
        <div className="hidden md:block">
          <ShopDesktop
            category={category}
            products={products}
            initialDesigns={initialDesigns}
            initialTotal={initialTotal}
            initialTotalPages={initialTotalPages}
            shopTabs={shopTabs}
            isActiveVariant={false}
          />
        </div>
        <div className="block md:hidden">
          <ShopMobile
            category={category}
            products={products}
            initialDesigns={initialDesigns}
            initialTotal={initialTotal}
            initialTotalPages={initialTotalPages}
            shopTabs={shopTabs}
            isActiveVariant={false}
          />
        </div>
      </>
    );
  }

  return device === 'desktop' ? (
    <ShopDesktop
      category={category}
      products={products}
      initialDesigns={initialDesigns}
      initialTotal={initialTotal}
      initialTotalPages={initialTotalPages}
      shopTabs={shopTabs}
      isActiveVariant={true}
    />
  ) : (
    <ShopMobile
      category={category}
      products={products}
      initialDesigns={initialDesigns}
      initialTotal={initialTotal}
      initialTotalPages={initialTotalPages}
      shopTabs={shopTabs}
      isActiveVariant={true}
    />
  );
}
