'use client';

import { useState } from 'react';
import { Box, ShoppingBag } from 'lucide-react';
import { ImageGallery } from '@/components/product/image-gallery';
import { useCartStore } from '@/lib/stores/cart-store';

interface EditionOption {
  id: string;
  label: string;
  size: string;
  price: number;
  available: number;
  color: string;
  images: string[];
}

interface EditionProductProps {
  productId: string;
  name: string;
  description: string;
  coverImage: string;
  endsAt: string | null;
  designId: string | null;
  garment: string;
  options: EditionOption[];
  previewOnly?: boolean;
}

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function EditionProduct({
  productId,
  name,
  description,
  coverImage,
  endsAt,
  designId,
  garment,
  options,
  previewOnly = false,
}: EditionProductProps) {
  const [selected, setSelected] = useState(
    () => options.find((option) => option.available > 0)?.id || options[0]?.id || '',
  );
  const [showStudio, setShowStudio] = useState(Boolean(designId));
  const addItem = useCartStore((state) => state.addItem);
  const setCartOpen = useCartStore((state) => state.setCartOpen);
  const option = options.find((item) => item.id === selected);
  const inBag = useCartStore((state) =>
    state.items
      .filter((item) => item.variantId === selected)
      .reduce((count, item) => count + item.quantity, 0),
  );
  const images = option?.images.length ? option.images : coverImage ? [coverImage] : [];
  const color = option?.color || '#202126';
  const studioQuery = designId
    ? new URLSearchParams({ editionPreview: '1', designId, garment, color })
    : null;
  const canAdd = !previewOnly && option && option.available > inBag;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-3">
        {studioQuery && (
          <div className="flex gap-2" aria-label="Product preview mode">
            <button
              type="button"
              aria-pressed={showStudio}
              onClick={() => setShowStudio(true)}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${showStudio ? 'bg-[#3B5EFF] text-white' : 'bg-white/5 text-ash'}`}
            >
              <Box size={16} /> 3D Studio
            </button>
            <button
              type="button"
              aria-pressed={!showStudio}
              onClick={() => setShowStudio(false)}
              className={`rounded-lg px-3 py-2 text-sm ${!showStudio ? 'bg-[#3B5EFF] text-white' : 'bg-white/5 text-ash'}`}
            >
              Photos
            </button>
          </div>
        )}
        {showStudio && studioQuery ? (
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-graphite">
            <iframe
              title={`${name} in 3D`}
              className="h-[clamp(340px,60vh,580px)] w-full border-0"
              src={`/tools/clothing-mockup/index.html?${studioQuery}`}
              loading="lazy"
              referrerPolicy="same-origin"
            />
            <p className="px-4 py-2 text-xs text-ash">
              View-only 3D preview. Drag to rotate, pinch or scroll to zoom.
            </p>
          </div>
        ) : (
          <ImageGallery
            key={option?.id}
            productName={name}
            colorHex={color}
            images={images}
            unoptimized
          />
        )}
      </div>
      <div className="space-y-5 rounded-2xl border border-white/10 bg-graphite p-5 sm:p-7">
        {option && (
          <p className="text-3xl font-semibold text-bone">{rupees.format(option.price)}</p>
        )}
        {previewOnly && (
          <p className="rounded-lg border border-[#3B5EFF]/30 bg-[#3B5EFF]/10 px-3 py-2 text-xs text-[#a7b7ff]">
            Preview only. Ordering opens on launch day.
          </p>
        )}
        {description && (
          <p className="whitespace-pre-line text-sm leading-relaxed text-ash">{description}</p>
        )}
        {endsAt && <p className="text-sm text-[#a7b7ff]">Drop closes {endsAt}</p>}
        {!!options.length && (
          <label className="block space-y-2 text-sm font-medium text-bone">
            <span>Choose an option</span>
            <select
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
              className="w-full rounded-lg border border-white/15 bg-charcoal px-3 py-3"
            >
              {options.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                  {item.size && ` · ${item.size}`}
                  {item.available === 0 ? ' · Sold out' : ''}
                </option>
              ))}
            </select>
          </label>
        )}
        <p aria-live="polite" className="text-sm text-ash">
          {option?.available ? `${option.available} left in this option` : 'Sold out'}
        </p>
        <button
          type="button"
          disabled={!canAdd}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#3B5EFF] px-4 py-3 font-semibold text-white disabled:bg-white/10 disabled:text-ash"
          onClick={() => {
            if (!canAdd || !option) return;
            addItem({
              productId,
              variantId: option.id,
              name,
              variant: option.label,
              size: option.size || undefined,
              price: option.price,
              image: images[0],
              quantity: 1,
              customization: null,
            });
            setCartOpen(true);
          }}
        >
          <ShoppingBag size={18} aria-hidden="true" />{' '}
          {previewOnly
            ? 'Available on launch day'
            : canAdd
              ? 'Add to bag'
              : option?.available
                ? 'Available stock already in bag'
                : 'Sold out'}
        </button>
      </div>
    </div>
  );
}
