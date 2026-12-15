import * as React from 'react';
import {
  ShoppingCart,
  Check,
  Plus,
  Sparkles,
  ArrowLeft,
} from '@gravity-ui/icons';
import { formatMoney } from '@/lib/api';
import { useCartStore } from '@/lib/stores/cart-store';
import type { Product } from '@/data/products';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function SimpleCustomizerIsland({ product }: { product: Product }) {
  const defaultImg = product.variants?.[0]?.images?.[0] || '/images/placeholder.webp';
  const [uploadedArt, setUploadedArt] = React.useState<string>('');
  const [customText, setCustomText] = React.useState('FREGORO STUDIO');
  const [textColor, setTextColor] = React.useState('#F5F1EA');
  const [scale, setScale] = React.useState(85);
  const [selectedSize, setSelectedSize] = React.useState(product.sizes?.[0] || 'Standard');
  const [adding, setAdding] = React.useState(false);
  const [added, setAdded] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setUploadedArt(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const price =
    (product.sizePrices && product.sizePrices[selectedSize]) ||
    product.variants?.[0]?.price ||
    product.basePrice ||
    699;

  const handleAdd = async () => {
    setAdding(true);
    try {
      useCartStore.getState().addItem({
        productId: product.id,
        variantId: product.variants?.[0]?.id || 'custom',
        name: `${product.name} (Custom)`,
        variant: 'Custom Edition',
        size: selectedSize,
        price,
        quantity: 1,
        image: defaultImg,
        customization: {
          text: customText,
          color: textColor,
          previewFileUrl: defaultImg,
          uploadedImage: uploadedArt || null,
        },
      });
      setAdded(true);
      useCartStore.getState().setCartOpen(true);
      setTimeout(() => setAdded(false), 1800);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="section-container max-w-6xl py-10 space-y-8">
      <a
        href={`/products/${product.categorySlug}/${product.slug}`}
        className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ash hover:text-bone"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Product
      </a>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Live Canvas Preview */}
        <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#121215] p-6 sm:p-10 flex items-center justify-center relative aspect-square overflow-hidden">
          <img src={defaultImg} alt={product.name} className="max-h-full max-w-full object-contain opacity-90" />

          <div
            className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none p-8"
            style={{ transform: `scale(${scale / 100})` }}
          >
            {uploadedArt && (
              <img
                src={uploadedArt}
                alt="Custom upload"
                className="max-w-[55%] max-h-[55%] object-contain rounded-lg shadow-2xl border border-white/20 mb-3"
              />
            )}
            {customText && (
              <span
                className="font-display font-black text-2xl sm:text-3xl tracking-tight text-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                style={{ color: textColor }}
              >
                {customText}
              </span>
            )}
          </div>
        </div>

        {/* Studio Controls */}
        <Card className="lg:col-span-5 p-6 sm:p-8 space-y-6 bg-[#121215] border-white/10">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-[#ED9518] font-bold">
              <Sparkles className="h-3.5 w-3.5" /> 2D Studio Customizer
            </span>
            <h1 className="font-display text-2xl font-bold text-bone mt-1">{product.name}</h1>
            <div className="font-mono text-2xl font-bold text-[#ED9518] mt-2">
              {formatMoney(price)}
            </div>
          </div>

          <div className="space-y-2">
            <span className="font-mono text-xs uppercase text-ash block">Upload Artwork</span>
            <Button type="button" variant="outline" className="w-full" onClick={() => fileRef.current?.click()}>
              <Plus className="h-4 w-4" /> Choose Image File (PNG / JPG)
            </Button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </div>

          <div className="space-y-2">
            <span className="font-mono text-xs uppercase text-ash block">Custom Typography</span>
            <Input value={customText} onChange={(e) => setCustomText(e.target.value)} placeholder="Add text..." />
            <div className="flex items-center gap-2 pt-1">
              {['#F5F1EA', '#0A0A0A', '#ED9518', '#3B5EFF', '#C45D3E'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setTextColor(hex)}
                  className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                    textColor === hex ? 'border-white scale-110' : 'border-white/20'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between font-mono text-xs">
              <span className="text-ash uppercase">Design Scale</span>
              <span className="text-bone">{scale}%</span>
            </div>
            <input type="range" min={40} max={130} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full" />
          </div>

          {product.sizes && product.sizes.length > 0 && (
            <div className="space-y-2">
              <span className="font-mono text-xs uppercase text-ash block">Size</span>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-3.5 py-1.5 rounded-lg border font-mono text-xs cursor-pointer ${
                      selectedSize === sz ? 'border-cobalt bg-cobalt text-bone' : 'border-smoke text-pearl'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Button
            size="lg"
            className="w-full bg-[#ED9518] text-charcoal hover:bg-[#ED9518]/90 font-bold"
            disabled={adding}
            onClick={handleAdd}
          >
            {added ? (
              <>
                <Check className="h-5 w-5" /> Added Custom Item
              </>
            ) : (
              <>
                <ShoppingCart className="h-5 w-5" /> Add Custom Design ({formatMoney(price)})
              </>
            )}
          </Button>
        </Card>
      </div>
    </div>
  );
}
