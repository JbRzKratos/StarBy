import { useEffect, useState } from 'react';
import categoriesData from '@/data/categories.json';
import { products as staticProducts } from '@/data/products';
import { fetchLiveCatalog } from '@/lib/live-catalog';
import { getRuntimeApiBase } from '@/lib/api';
import { getPrebuiltWallBySlug } from '@/lib/wall-studio/prebuilt-walls-data';
import { ShopClient } from '@/components/shop/shop.client';
import { ProductDetailClient } from '@/components/product/product-detail-client';
import { PrebuiltWallDetail } from '@/components/wall-studio/prebuilt-wall-detail';
import { getProductHref } from '@/components/product/product-card/product-card.shared';

export function DynamicProductView() {
  const [pathname, setPathname] = useState('');
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'category' | 'product' | 'prebuilt' | 'notfound'>('category');
  const [resolvedCategory, setResolvedCategory] = useState<any>(null);
  const [resolvedCategories, setResolvedCategories] = useState<any[]>(categoriesData);
  const [resolvedProducts, setResolvedProducts] = useState<any[]>(staticProducts);
  const [resolvedProduct, setResolvedProduct] = useState<any>(null);
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
  const [prebuiltWall, setPrebuiltWall] = useState<any>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setPathname(window.location.pathname);
  }, []);

  useEffect(() => {
    if (!pathname) return;
    let cancelled = false;
    setLoading(true);

    const trimmed = pathname.replace(/^\/+|\/+$/g, '');
    const parts = trimmed.split('/');
    // parts[0] === 'products'
    const catSlug = parts[1] && parts[1] !== 'view' ? decodeURIComponent(parts[1]) : 'all';
    const prodSlug = parts[2] ? decodeURIComponent(parts[2]) : '';

    void (async () => {
      try {
        const liveCatalog = await fetchLiveCatalog();
        const cats = liveCatalog?.categories?.length ? liveCatalog.categories : categoriesData;
        const prods = liveCatalog?.products?.length ? liveCatalog.products : staticProducts;
        if (cancelled) return;
        setResolvedCategories(cats);
        setResolvedProducts(prods);

        if (prodSlug) {
          const prebuilt = catSlug === 'wall-studio' ? getPrebuiltWallBySlug(prodSlug) : null;
          if (prebuilt) {
            const matchedProd = prods.find(
              (p) => p.slug === prodSlug || p.id === `prebuilt_${prebuilt.slug}` || p.id === prodSlug,
            );
            setPrebuiltWall(prebuilt);
            setResolvedProduct(matchedProd || { id: `prebuilt_${prebuilt.slug}`, basePrice: prebuilt.basePrice });
            setMode('prebuilt');
            return;
          }

          let foundProd = prods.find(
            (p) =>
              String(p.slug || '').toLowerCase() === prodSlug.toLowerCase() ||
              String(p.id || '').toLowerCase() === prodSlug.toLowerCase(),
          );
          let foundRelated: any[] = [];
          let foundCat: any = null;

          if (!foundProd) {
            const res = await fetch(`${getRuntimeApiBase()}/api/products/${encodeURIComponent(prodSlug)}`, {
              cache: 'no-store',
            }).catch(() => null);
            if (res?.ok) {
              const data = await res.json();
              foundProd = data?.product || null;
              foundCat = data?.category || null;
              foundRelated = Array.isArray(data?.relatedProducts) ? data.relatedProducts : [];
            }
          }

          if (cancelled) return;
          if (foundProd) {
            if (foundProd.categorySlug === 'magazine') {
              window.location.replace(getProductHref(foundProd));
              return;
            }
            setResolvedProduct(foundProd);
            setResolvedCategory(
              foundCat ||
                cats.find((c) => c.slug === foundProd.categorySlug) || {
                  slug: foundProd.categorySlug || catSlug,
                  name: foundProd.categorySlug || catSlug,
                },
            );
            setRelatedProducts(
              foundRelated.length > 0
                ? foundRelated
                : prods
                    .filter((p) => p.id !== foundProd.id && p.categorySlug === foundProd.categorySlug)
                    .slice(0, 4),
            );
            setMode('product');
          } else {
            setMode('notfound');
          }
          return;
        }

        // Category or All view
        if (catSlug === 'all') {
          setResolvedCategory({
            slug: 'all',
            name: 'All Products',
            tagline: 'Curated Streetwear, Wall Art & Custom Studio Essentials.',
            description: 'Explore our complete collection of customizable apparel, posters, and wall studios.',
            productCount: prods.length,
            featured: true,
            gradient: 'linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%)',
          });
          setMode('category');
          return;
        }

        const matchedCat = cats.find((c) => String(c.slug).toLowerCase() === catSlug.toLowerCase());
        if (matchedCat) {
          setResolvedCategory(matchedCat);
          setMode('category');
        } else {
          // Allow newly created category from products even if Category row wasn't added separately
          const catProducts = prods.filter(
            (p) => String(p.categorySlug || '').toLowerCase() === catSlug.toLowerCase(),
          );
          if (catProducts.length > 0) {
            setResolvedCategory({
              slug: catSlug,
              name: catSlug.replace(/[-_]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
              tagline: 'Studio Collection',
              description: '',
              productCount: catProducts.length,
              featured: false,
              gradient: 'linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%)',
            });
            setMode('category');
          } else {
            setMode('notfound');
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-32 sm:px-6 lg:px-10">
        <div className="h-96 rounded-2xl bg-graphite/60 animate-pulse" />
      </main>
    );
  }

  if (mode === 'prebuilt' && prebuiltWall) {
    return (
      <PrebuiltWallDetail
        wall={prebuiltWall}
        initialProductId={resolvedProduct?.id}
        initialPrice={resolvedProduct?.basePrice}
      />
    );
  }

  if (mode === 'product' && resolvedProduct) {
    return <ProductDetailClient product={resolvedProduct} />;
  }

  if (mode === 'category' && resolvedCategory) {
    const slug = String(resolvedCategory.slug || 'all');
    const filtered =
      slug === 'all'
        ? resolvedProducts
        : resolvedProducts.filter((p) => {
            const pc = String(p.categorySlug || '').toLowerCase();
            return slug === 'tees' ? pc === 'tees' || pc === 'oversized-tees' : pc === slug.toLowerCase();
          });
    return (
      <ShopClient
        category={slug}
        products={filtered}
      />
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-32 text-center space-y-4">
      <h1 className="text-3xl font-bold text-bone">Product Not Found</h1>
      <p className="text-sm text-ash">
        The requested product or category could not be located in our live catalog.
      </p>
      <a
        href="/products"
        className="inline-block rounded-lg bg-[#3B5EFF] px-6 py-3 text-sm font-semibold text-white"
      >
        Browse All Products
      </a>
    </main>
  );
}
