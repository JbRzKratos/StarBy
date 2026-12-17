import { useEffect, useState } from 'react';
import { getRuntimeApiBase } from '@/lib/api';
import { EditionProduct } from '@/components/shop/edition-product';
import { editionGarment, isEditionApparel } from '@/lib/limited-edition/shared';

interface LiveEditionPayload {
  id: string;
  slug: string;
  productId: string;
  name: string;
  title?: string;
  tagline: string;
  description: string;
  coverImage: string;
  endsAt: string | null;
  designId: string | null;
  state: 'live' | 'scheduled' | 'paused' | 'ended';
  product?: Record<string, any> | null;
  stock?: Array<Record<string, any>>;
}

export function DynamicEditionView({ initialSlug }: { initialSlug?: string }) {
  const [slug, setSlug] = useState(initialSlug || '');
  const [edition, setEdition] = useState<LiveEditionPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined' && !initialSlug) {
      const m = window.location.pathname.match(/^\/limited-edition\/([^/]+)/);
      if (m?.[1] && m[1] !== 'view') {
        setSlug(decodeURIComponent(m[1]));
      }
    }
  }, [initialSlug]);

  useEffect(() => {
    if (!slug) {
      if (typeof window !== 'undefined') setLoading(false);
      return;
    }
    let cancelled = false;
    fetch(`${getRuntimeApiBase()}/api/limited-edition/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.edition) {
          setEdition(data.edition);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-28 sm:px-6 lg:px-10">
        <div className="h-96 rounded-2xl bg-graphite/60 animate-pulse" />
      </main>
    );
  }

  if (!edition) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-32 text-center space-y-4">
        <h1 className="text-3xl font-bold text-bone">Drop Not Found</h1>
        <p className="text-sm text-ash">
          This limited edition release is currently unavailable or has ended.
        </p>
        <a
          href="/products/all"
          className="inline-block rounded-lg bg-[#3B5EFF] px-6 py-3 text-sm font-semibold text-white"
        >
          Browse Collection
        </a>
      </main>
    );
  }

  const prod = edition.product;
  const stockRows = Array.isArray(edition.stock) ? edition.stock : [];
  const options =
    stockRows.length > 0
      ? stockRows.map((s) => ({
          id: String(s.variantId || s.id),
          label: String(s.variant?.name || s.variantId || 'Standard'),
          size: String(s.size || ''),
          price: Math.round(Number(s.price || prod?.basePrice || 699)),
          available: Number(s.available ?? s.capacity ?? 0),
          color: String(s.variant?.colorHex || '#202126'),
          images: Array.isArray(s.variant?.images) ? s.variant.images : [],
        }))
      : (prod?.variants || []).map((v: any) => ({
          id: String(v.id),
          label: String(v.name || 'Standard'),
          size: Array.isArray(prod?.sizes) && prod.sizes[0] ? String(prod.sizes[0]) : 'L',
          price: Math.round(Number(v.price || prod?.basePrice || 699)),
          available: Number(v.stockQuantity ?? 25),
          color: String(v.colorHex || '#202126'),
          images: Array.isArray(v.images) ? v.images : [],
        }));

  const garment = isEditionApparel(prod?.categorySlug)
    ? editionGarment(prod?.id || '', prod?.slug || '')
    : '';

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-10">
      <div className="mb-8 space-y-2">
        <span className="inline-block rounded-full border border-[#3B5EFF]/40 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-[#a7b7ff]">
          Limited Edition · {edition.state}
        </span>
        <h1 className="text-3xl font-bold text-bone sm:text-5xl">{edition.name}</h1>
        {edition.tagline && <p className="text-base text-ash">{edition.tagline}</p>}
      </div>
      <EditionProduct
        productId={edition.productId}
        name={edition.name}
        description={edition.description}
        coverImage={edition.coverImage}
        endsAt={edition.endsAt ? new Date(edition.endsAt).toLocaleDateString('en-IN') : null}
        designId={edition.designId}
        garment={garment}
        options={options}
        previewOnly={edition.state !== 'live'}
      />
    </main>
  );
}
