'use client';

import { useRef, useState, useEffect, useMemo } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from '@/lib/gsap-config';
import { useSearchStore } from '@/lib/stores/search-store';
import type { Product } from '@/data/products';
import { usePrice } from '@/lib/hooks/usePrice';
import { getRuntimeApiBase } from '@/lib/api';
import { isProductComingSoon, isCategoryComingSoon } from '@/data/categories';
import { getProductHref } from '@/components/product/product-card/product-card.shared';
import { matchesProductSearch } from '@/lib/shop/product-classifier';
import Link from 'next/link';
import Image from 'next/image';

const CATEGORY_LABELS: Record<string, string> = {
  tees: 'Tees',
  hoodies: 'Hoodies',
  posters: 'Posters',
  'split-posters': 'Split Posters',
  'mugs-cups': 'Cups & Mugs',
  stationery: 'Stationery',
  accessories: 'Accessories',
  'wall-studio': 'Wall Studio',
  skins: 'Skins',
  magazine: 'Magazine',
};

const ALL_CATEGORIES = Object.keys(CATEGORY_LABELS);

function scoreProduct(p: Product, q: string): number {
  const lq = q.toLowerCase();
  if (p.name.toLowerCase().startsWith(lq)) return 4;
  if (p.name.toLowerCase().includes(lq)) return 3;
  if (p.categorySlug.includes(lq)) return 2;
  if (p.tags && p.tags.some((t) => t.toLowerCase().includes(lq))) return 1;
  if (matchesProductSearch(p, q)) return 0.5;
  return 0;
}

export function SearchOverlay() {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isOpen = useSearchStore((s) => s.isOpen);
  const setSearchOpen = useSearchStore((s) => s.setSearchOpen);

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const { formatPrice } = usePrice();

  // Load the live catalogue only when search is opened. Keeping the 500+ item
  // catalogue out of this chunk avoids shipping it on every storefront page.
  useEffect(() => {
    if (!isOpen || allProducts.length > 0) return;

    let cancelled = false;
    setCatalogLoading(true);

    const applyFallbackCatalog = async () => {
      try {
        const { products } = await import('@/data/products');
        if (!cancelled) setAllProducts(products);
      } catch {
        // Ignore
      }
    };

    fetch(`${getRuntimeApiBase()}/api/products`)
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data) => {
        if (cancelled) return;
        if (data && Array.isArray(data.products) && data.products.length > 0) {
          setAllProducts(data.products);
        } else {
          await applyFallbackCatalog();
        }
      })
      .catch(async (err) => {
        console.warn('[search-overlay] Error fetching live products:', err);
        await applyFallbackCatalog();
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, allProducts.length]);

  // Debounce the query by 250ms
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  useGSAP(
    () => {
      if (!containerRef.current) return;

      if (isOpen) {
        document.body.style.overflow = 'hidden';
        gsap.set(containerRef.current, { display: 'flex' });
        gsap.fromTo(
          containerRef.current,
          { opacity: 0, y: -20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.3,
            ease: 'power2.out',
            onComplete: () => inputRef.current?.focus(),
          },
        );
      } else {
        gsap.to(containerRef.current, {
          opacity: 0,
          y: -20,
          duration: 0.2,
          ease: 'power2.in',
          onComplete: () => {
            gsap.set(containerRef.current, { display: 'none' });
            document.body.style.overflow = '';
            setQuery('');
            setDebouncedQuery('');
            setSelectedCategory(null);
          },
        });
      }
    },
    { dependencies: [isOpen], scope: containerRef },
  );

  const results = useMemo(() => {
    const q = debouncedQuery.trim();
    let filtered = allProducts;

    // Category filter
    if (selectedCategory) {
      filtered = filtered.filter((p) => p.categorySlug === selectedCategory);
    }

    // Text search — score + rank
    if (q) {
      filtered = filtered
        .map((p) => ({ p, score: scoreProduct(p, q) }))
        .filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score)
        .map(({ p }) => p);
    }

    return filtered;
  }, [debouncedQuery, selectedCategory, allProducts]);

  const hasFilters = !!selectedCategory || debouncedQuery.trim() !== '';
  const isEmpty = !catalogLoading && debouncedQuery.trim() !== '' && results.length === 0;

  // Show top results with responsive scroll
  const displayResults = results.slice(0, 24);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Search products"
      className="fixed inset-0 z-[160] hidden flex-col bg-charcoal/95 backdrop-blur-md h-full h-[100dvh] max-h-[100dvh] overflow-hidden"
    >
      <div className="w-full max-w-[var(--container-max)] mx-auto px-4 sm:px-[var(--section-px)] pt-[calc(1.5rem+env(safe-area-inset-top,0px))] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] md:py-12 flex flex-col h-full">
        {/* Search input row */}
        <div className="flex items-center gap-3 sm:gap-4 mb-6 md:mb-8">
          <svg
            className="w-6 h-6 text-pearl shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            ref={inputRef}
            id="search-input"
            type="search"
            placeholder="Search products, styles, collections…"
            aria-label="Search products, styles, and collections"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchOpen(false);
            }}
            className="flex-1 min-w-0 bg-transparent border-none text-display-sm md:text-[clamp(1.75rem,1.25rem+1.5vw,3rem)] leading-none font-display text-bone focus:outline-none placeholder:text-smoke truncate"
          />
          <button
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="flex-shrink-0 flex items-center justify-center gap-2 px-3.5 py-2 min-h-[44px] min-w-[44px] rounded-full bg-[#1A1A1E] border border-[#F5F1EA]/20 text-[#F5F1EA]/70 hover:text-white hover:border-white/50 hover:bg-[#2A2A2F] transition-all duration-200 group"
          >
            <span className="font-mono text-[10px] uppercase tracking-widest font-bold hidden sm:inline text-[#F5F1EA]/50 group-hover:text-white">
              ESC
            </span>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Category filter chips */}
        <div className="flex flex-wrap gap-2 mb-6">
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory((prev) => (prev === cat ? null : cat))}
              className={`px-3 py-1.5 min-h-[36px] flex items-center rounded-full font-mono text-[11px] uppercase tracking-widest border transition-all ${
                selectedCategory === cat
                  ? 'bg-cobalt border-cobalt text-bone font-bold'
                  : 'bg-transparent border-smoke/40 text-pearl hover:border-pearl hover:text-bone'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
          {hasFilters && (
            <button
              onClick={() => {
                setQuery('');
                setDebouncedQuery('');
                setSelectedCategory(null);
              }}
              className="px-3 py-1.5 rounded-full font-mono text-[11px] uppercase tracking-widest border border-ember/50 text-ember hover:bg-ember/10 transition-all"
            >
              ✕ Clear all
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto pr-2 pb-24 scrollbar-thin scrollbar-thumb-smoke/30 scrollbar-track-transparent">
          {isEmpty ? (
            <div className="flex flex-col items-center py-20 gap-4 text-center">
              <svg
                className="w-10 h-10 text-smoke"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <p className="font-mono text-body-md text-ash">
                No results for <span className="text-bone">&ldquo;{debouncedQuery}&rdquo;</span>
              </p>
              <p className="font-mono text-caption text-smoke">
                Try different keywords or remove filters
              </p>
            </div>
          ) : !debouncedQuery && !selectedCategory ? (
            // Default state: show category browse
            <div>
              <p className="font-mono text-caption text-ash uppercase tracking-widest mb-4">
                Browse Categories
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {ALL_CATEGORIES.map((cat) => {
                  const isCatComingSoon = isCategoryComingSoon(cat);
                  return (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className="group p-4 bg-graphite border border-smoke/30 rounded-xl text-left hover:border-cobalt/50 hover:bg-graphite/80 transition-all relative overflow-hidden"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-bone text-lg group-hover:text-cobalt transition-colors">
                          {CATEGORY_LABELS[cat]}
                        </span>
                        {isCatComingSoon && (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[8px] font-mono font-medium text-amber-300 uppercase tracking-wider">
                            Soon
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-pearl mt-1">
                        {allProducts.filter((p) => p.categorySlug === cat).length} products
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <p className="font-mono text-caption text-ash uppercase tracking-widest mb-4">
                {displayResults.length} result{displayResults.length !== 1 ? 's' : ''}
                {selectedCategory
                  ? ` in ${CATEGORY_LABELS[selectedCategory] ?? selectedCategory}`
                  : ''}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {displayResults.map((product) => {
                  const isProdComingSoon = isProductComingSoon(product);
                  return (
                    <Link
                      key={product.id}
                      href={getProductHref(product)}
                      onClick={() => setSearchOpen(false)}
                      className="group flex flex-col gap-3"
                    >
                      <div className="aspect-[4/5] relative rounded-xl overflow-hidden bg-graphite border border-smoke/30">
                        {(product.cdnThumbnailUrl || product.variants[0]?.images[0]) ? (
                          <Image
                            src={product.cdnThumbnailUrl || product.variants[0].images[0]}
                            alt={product.name}
                            fill
                            sizes="(max-width: 424px) 100vw, (max-width: 1023px) 50vw, 33vw"
                            className="object-cover opacity-80 group-hover:scale-105 group-hover:opacity-100 transition-[transform,opacity] duration-500"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="font-display text-2xl text-smoke font-bold">
                              {product.name[0]}
                            </span>
                          </div>
                        )}
                        {isProdComingSoon && (
                          <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-[8px] font-mono font-medium text-amber-300 uppercase tracking-wider backdrop-blur-sm flex items-center gap-1 shadow-lg">
                            <span className="w-1 h-1 rounded-full bg-amber-400 animate-pulse" />
                            Coming Soon
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-display text-lg text-bone group-hover:text-cobalt transition-colors">
                          {product.name}
                        </span>
                        <div className="flex items-center justify-between">
                          <p className="font-mono text-caption text-ash capitalize">
                            {CATEGORY_LABELS[product.categorySlug] ?? product.categorySlug}
                          </p>
                          <span className="font-mono text-caption text-pearl">
                            {isProdComingSoon ? (
                              <span className="text-amber-400 font-medium text-[10px] uppercase tracking-wider">
                                Coming Soon
                              </span>
                            ) : (
                              formatPrice(product.basePrice)
                            )}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
