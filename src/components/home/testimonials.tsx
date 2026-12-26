'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import type { HomeReviewItem } from '@/lib/services/reviews-service';
import { getRuntimeApiBase } from '@/lib/api';

interface TestimonialsProps {
  initialReviews?: HomeReviewItem[];
}

export function Testimonials({ initialReviews = [] }: TestimonialsProps) {
  const [reviews, setReviews] = useState<HomeReviewItem[]>(initialReviews);

  // Re-fetch on client mount to ensure instant freshness when reviews are newly posted
  useEffect(() => {
    let isMounted = true;
    fetch(`${getRuntimeApiBase()}/api/reviews/home`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data.success && Array.isArray(data.reviews)) {
          setReviews(data.reviews);
        }
      })
      .catch((err) => {
        console.warn('Live review refresh note:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter ONLY positive reviews (rating >= 4)
  const positiveReviews = useMemo(
    () => reviews.filter((r) => r.rating >= 4),
    [reviews]
  );

  // Compute live review summary stats
  const stats = useMemo(() => {
    if (positiveReviews.length === 0) {
      return { avg: '5.0', count: 0 };
    }
    const sum = positiveReviews.reduce((acc, curr) => acc + curr.rating, 0);
    const avg = (sum / positiveReviews.length).toFixed(1);
    return { avg, count: positiveReviews.length };
  }, [positiveReviews]);

  // When there are few reviews (e.g. 1, 2, or 3), fill the track with repeated copies
  // so the marquee animation is full, continuous, and scrolls smoothly like before
  const marqueeItems = useMemo(() => {
    if (positiveReviews.length === 0) return [];

    const TARGET_MIN_TRACK_ITEMS = 10;
    let filled: HomeReviewItem[] = [...positiveReviews];

    while (filled.length < TARGET_MIN_TRACK_ITEMS) {
      filled = [...filled, ...positiveReviews];
    }

    return [
      ...filled.map((t, idx) => ({ ...t, _key: `orig-${t.id}-${idx}` })),
      ...filled.map((t, idx) => ({ ...t, _key: `copy-${t.id}-${idx}` })),
    ];
  }, [positiveReviews]);

  return (
    <section className="py-[var(--section-py)] overflow-hidden bg-charcoal">
      <div className="section-container mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="overline-label block mb-3 text-cobalt">Customer Reviews</span>
          <h2 className="font-display text-display-md font-bold text-bone">
            What People Create &amp; Say
          </h2>
        </div>
        <div className="flex items-center gap-3 bg-graphite px-4 py-2 rounded-full border border-smoke/40 w-fit">
          <div className="flex text-amber-400 text-sm">★★★★★</div>
          <span className="font-mono text-caption text-bone">{stats.avg}/5</span>
          <span className="font-mono text-caption text-pearl border-l border-smoke/50 pl-3">
            {stats.count > 0
              ? `${stats.count} Verified Review${stats.count > 1 ? 's' : ''}`
              : 'Verified Buyers'}
          </span>
        </div>
      </div>

      {positiveReviews.length === 0 ? (
        <div className="section-container">
          <div className="bg-graphite/40 border border-smoke/30 rounded-2xl p-10 text-center max-w-xl mx-auto flex flex-col items-center">
            <div className="flex text-amber-400 text-lg mb-3">★★★★★</div>
            <h3 className="font-display text-xl text-bone mb-2">Be the First to Review</h3>
            <p className="font-sans text-sm text-pearl mb-6">
              Purchased one of our custom pieces or posters? Share your review to see it featured here on our homepage!
            </p>
            <Link
              href="/products"
              className="bg-cobalt hover:bg-cobalt/80 text-white font-mono text-xs uppercase tracking-wider py-2.5 px-6 rounded-full transition-colors"
            >
              Explore Products
            </Link>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden group py-4">
          <div className="animate-marquee flex gap-4 md:gap-6 px-4 md:px-8 w-max">
            {marqueeItems.map((t) => {
              const quoteLength = t.quote.length;
              const isShort = quoteLength < 90 && !t.title;
              const isLong = quoteLength > 180;

              return (
                <div
                  key={t._key}
                  className="flex-shrink-0 w-[320px] md:w-[380px] h-[270px] md:h-[290px] flex flex-col justify-between bg-graphite border border-smoke/60 rounded-2xl p-6 md:p-7 hover:border-cobalt/40 transition-colors shadow-lg shadow-black/20"
                >
                  {/* Card Header: Stars + Verified Badge */}
                  <div className="flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-0.5 text-amber-400 text-sm">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span
                          key={i}
                          className={i < t.rating ? 'text-amber-400' : 'text-smoke/30'}
                        >
                          ★
                        </span>
                      ))}
                    </div>
                    <span className="font-mono text-[10px] text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full uppercase tracking-wider font-semibold border border-emerald-500/20">
                      ✓ Verified Buyer
                    </span>
                  </div>

                  {/* Card Body: Dynamic Sizing for Short, Medium, & Long Reviews */}
                  <div className="flex-1 mt-4 mb-3 flex flex-col justify-center min-h-0">
                    {t.title && (
                      <h4 className="font-display text-sm md:text-base font-semibold text-bone mb-1.5 truncate text-left">
                        {t.title}
                      </h4>
                    )}

                    {isShort ? (
                      <p className="font-display text-base md:text-lg text-bone leading-snug text-left font-medium">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                    ) : isLong ? (
                      <div className="max-h-[115px] overflow-y-auto pr-1 text-left [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-smoke/50 [&::-webkit-scrollbar-thumb]:rounded-full">
                        <p className="font-display text-xs md:text-sm text-bone/90 leading-relaxed">
                          &ldquo;{t.quote}&rdquo;
                        </p>
                      </div>
                    ) : (
                      <p className="font-display text-xs md:text-sm text-bone/90 leading-relaxed text-left line-clamp-4">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Card Footer: Reviewer & Product */}
                  <div className="flex items-center gap-3 pt-3.5 border-t border-smoke/40 mt-auto shrink-0">
                    <div className="w-8 h-8 rounded-full bg-cobalt/20 text-cobalt flex items-center justify-center font-mono font-bold text-xs shrink-0 border border-cobalt/30">
                      {t.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <p className="font-display text-xs md:text-sm text-bone truncate font-medium">
                        {t.name}
                      </p>
                      <p className="font-mono text-[11px] text-ash truncate">
                        {t.handle}
                      </p>
                    </div>
                    {t.productSlug && t.categorySlug ? (
                      <Link
                        href={
                          t.categorySlug === 'split-posters'
                            ? `/split-poster/?poster=${encodeURIComponent(t.productSlug)}`
                            : `/products/${t.categorySlug}/${t.productSlug}`
                        }
                        className="font-mono text-[11px] text-pearl hover:text-cobalt transition-colors shrink-0 max-w-[120px] truncate"
                        title={t.product}
                      >
                        {t.product}
                      </Link>
                    ) : (
                      <span
                        className="font-mono text-[11px] text-pearl shrink-0 max-w-[120px] truncate"
                        title={t.product}
                      >
                        {t.product}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
