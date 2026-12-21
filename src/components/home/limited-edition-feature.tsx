import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { editionSummary } from '@/lib/limited-edition/catalog';
import { editionStateLabels, type EditionState } from '@/lib/limited-edition/shared';
import { getRuntimeApiBase } from '@/lib/api';

type EditionSummary = ReturnType<typeof editionSummary>;

export function LimitedEditionFeature({ edition: initialEdition }: { edition: EditionSummary | null }) {
  const [edition, setEdition] = useState<EditionSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${getRuntimeApiBase()}/api/limited-edition/featured`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (!data || data.edition === null) {
          setEdition(null);
          return;
        }
        if (data.edition) {
          setEdition({
            slug: data.edition.slug,
            name: data.edition.name || data.edition.title,
            tagline: data.edition.tagline || '',
            image: data.edition.image || data.edition.coverImage || '',
            state: (data.edition.state || 'live') as EditionState,
          });
        }
      })
      .catch(() => {
        if (!cancelled && initialEdition?.state === 'live') {
          setEdition(initialEdition);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [initialEdition]);

  if (!edition) return null;
  const live = edition.state === 'live';

  return (
    <section
      aria-label="Limited Edition"
      className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-10"
    >
      <Link
        href={`/limited-edition/${edition.slug}`}
        className={`group grid overflow-hidden rounded-2xl border bg-graphite md:grid-cols-2 ${
          live ? 'border-[#3B5EFF]/40' : 'border-white/10'
        }`}
      >
        <div className="flex flex-col items-start justify-center gap-4 p-6 sm:p-10">
          <span
            className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest ${
              live
                ? 'border-[#3B5EFF]/50 text-[#a7b7ff]'
                : 'border-white/15 text-ash'
            }`}
          >
            Limited Edition
          </span>
          <h2 className="text-3xl font-bold text-bone sm:text-5xl">{edition.name}</h2>
          {edition.tagline && (
            <p className="max-w-md text-sm text-ash sm:text-base">{edition.tagline}</p>
          )}
          <span
            className={`mt-2 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold ${
              live
                ? 'bg-[#3B5EFF] text-white group-hover:bg-[#294ce8]'
                : 'bg-white/10 text-ash'
            }`}
          >
            {live ? 'View Drop' : editionStateLabels[edition.state]}{' '}
            <ArrowUpRight size={16} aria-hidden="true" />
          </span>
        </div>
        {edition.image && (
          <div
            className={`relative aspect-[16/9] overflow-hidden bg-charcoal md:order-first md:aspect-[4/3] ${
              live ? '' : 'opacity-50 grayscale'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={edition.image}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
        )}
      </Link>
    </section>
  );
}
