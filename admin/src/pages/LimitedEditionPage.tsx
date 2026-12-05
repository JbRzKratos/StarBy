import { useEffect, useState, useCallback, useMemo } from 'react';
import { Tag, Magnifier, TrashBin } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { AdminToast, useToast } from '@/components/ui/toast';

function editionStateLabel(drop: any) {
  if (!drop.enabled) return 'paused';
  const now = Date.now();
  if (drop.startsAt && new Date(drop.startsAt).getTime() > now) return 'scheduled';
  if (drop.endsAt && new Date(drop.endsAt).getTime() < now) return 'ended';
  return 'live';
}

function toDatetimeLocal(iso?: string | null) {
  if (!iso) return '';
  return new Date(iso).toISOString().slice(0, 16);
}

export function LimitedEditionPage() {
  const { toast, show, dismiss } = useToast();
  const [products, setProducts] = useState<any[]>([]);
  const [editions, setEditions] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    tagline: '',
    description: '',
    coverImage: '',
    designId: '',
    startsAt: '',
    endsAt: '',
    enabled: true,
  });
  const [stockMap, setStockMap] = useState<Record<string, { capacity: number; price: number }>>({});

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getLimitedEditions();
      setProducts(res.products || []);
      setEditions(res.editions || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q),
    );
  }, [products, search]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId],
  );

  const currentEdition = useMemo(
    () => editions.find((e) => e.productId === selectedProductId) || null,
    [editions, selectedProductId],
  );

  function selectProduct(pid: string) {
    setSelectedProductId(pid);
    const prod = products.find((p) => p.id === pid);
    const ed = editions.find((e) => e.productId === pid);
    if (!prod) return;

    setForm({
      title: ed?.title || prod.name,
      tagline: ed?.tagline || prod.tagline || '',
      description: ed?.description || prod.description || '',
      coverImage: ed?.coverImage || prod.variants?.[0]?.images?.[0] || '',
      designId: ed?.designId || '',
      startsAt: toDatetimeLocal(ed?.startsAt),
      endsAt: toDatetimeLocal(ed?.endsAt),
      enabled: ed ? Boolean(ed.enabled) : true,
    });

    const sizes = Array.isArray(prod.sizes) && prod.sizes.length > 0 ? Array.from(new Set(prod.sizes)) : [''];
    const map: Record<string, { capacity: number; price: number }> = {};
    for (const v of prod.variants || []) {
      for (const s of sizes as string[]) {
        const key = `${v.id}::${s}`;
        const existingRow = ed?.stock?.find((r: any) => r.variantId === v.id && r.size === s);
        map[key] = {
          capacity: existingRow ? existingRow.capacity : 25,
          price: existingRow ? existingRow.price : v.price || prod.basePrice || 699,
        };
      }
    }
    setStockMap(map);
  }

  async function handleSaveEdition(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct) return;
    setSaving(true);
    try {
      const sizes =
        Array.isArray(selectedProduct.sizes) && selectedProduct.sizes.length > 0
          ? (Array.from(new Set(selectedProduct.sizes)) as string[])
          : [''];
      const stockRows = (selectedProduct.variants || []).flatMap((v: any) =>
        sizes.map((size) => {
          const entry = stockMap[`${v.id}::${size}`] || { capacity: 25, price: v.price || 699 };
          return {
            variantId: v.id,
            size,
            capacity: entry.capacity,
            price: entry.price,
          };
        }),
      );
      await adminApi.saveLimitedEdition({
        productId: selectedProduct.id,
        ...form,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
        stockRows,
      });
      await load();
      show('Limited Edition drop saved', 'success');
    } catch (err: any) {
      show(err?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(ed: any) {
    try {
      await adminApi.toggleLimitedEdition(ed.id, !ed.enabled);
      await load();
      show(`Drop ${!ed.enabled ? 'enabled' : 'paused'}`, 'success');
    } catch {
      show('Failed toggling drop', 'error');
    }
  }

  async function handleRemove() {
    if (!removeId) return;
    try {
      await adminApi.deleteLimitedEdition(removeId);
      setRemoveId(null);
      await load();
      show('Drop removed', 'success');
    } catch {
      show('Failed removing drop', 'error');
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-[#8197ff] flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5" /> Storefront Drops
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white font-display">Limited Edition</h1>
        <p className="mt-1 text-sm text-[#8C8C96]">
          Set a fixed run for a catalogue product. The newest active drop appears on the homepage.
        </p>
      </div>

      {/* Configured Drops */}
      {editions.length > 0 && (
        <ul className="space-y-2 rounded-xl border border-white/10 bg-[#1A1A1E] p-4">
          {editions.map((drop, index) => (
            <li key={drop.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <button
                type="button"
                onClick={() => selectProduct(drop.productId)}
                className="underline underline-offset-4 text-white hover:text-[#3B5EFF] cursor-pointer"
              >
                {drop.productName}
              </button>
              <div className="flex items-center gap-3">
                <span className="capitalize text-xs font-mono text-[#8C8C96]">
                  {index === 0 ? 'Homepage · ' : ''}
                  {editionStateLabel(drop)}
                </span>
                <Switch checked={Boolean(drop.enabled)} onCheckedChange={() => handleToggle(drop)} />
                <button
                  onClick={() => setRemoveId(drop.id)}
                  className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                  title="Remove drop"
                >
                  <TrashBin className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Product Picker */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-[#1A1A1E] p-4">
        <div className="min-w-[180px] flex-1 space-y-1.5">
          <label className="text-xs font-mono text-[#8C8C96]">Search products</label>
          <div className="relative">
            <Magnifier className="w-3.5 h-3.5 text-[#8C8C96] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              className="pl-8"
              placeholder="Name or slug…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="min-w-[220px] flex-1 space-y-1.5">
          <label className="text-xs font-mono text-[#8C8C96]">Catalogue product</label>
          <select
            value={selectedProductId}
            onChange={(e) => selectProduct(e.target.value)}
            className="w-full h-9 rounded-lg border border-white/15 bg-black/25 px-3 text-sm text-white"
          >
            <option value="">Choose a product...</option>
            {filteredProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.slug}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Drop Editor Form */}
      {selectedProduct && (
        <form
          onSubmit={handleSaveEdition}
          className="space-y-5 rounded-xl border border-white/10 bg-[#1A1A1E] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">{selectedProduct.name}</h2>
            {currentEdition && (
              <a
                href={`/limited-edition/${currentEdition.slug}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-mono text-[#3B5EFF] underline"
              >
                Open Drop Page →
              </a>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-mono text-[#8C8C96]">Drop title</label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-mono text-[#8C8C96]">Homepage tagline</label>
              <Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-mono text-[#8C8C96]">Starts at</label>
              <Input
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-mono text-[#8C8C96]">Ends at</label>
              <Input
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-mono text-[#8C8C96]">Drop Description</label>
            <Textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-mono uppercase text-[#8C8C96]">
              Per-Variant & Size Run Capacity / Price
            </h3>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {Object.entries(stockMap).map(([key, vals]) => {
                const [vid, sz] = key.split('::');
                const variant = (selectedProduct.variants || []).find((v: any) => v.id === vid);
                return (
                  <div
                    key={key}
                    className="grid grid-cols-3 gap-3 items-center p-2.5 rounded-lg bg-black/25 border border-white/10 text-xs font-mono"
                  >
                    <span className="text-white truncate">
                      {variant?.name || vid} {sz ? `· ${sz}` : ''}
                    </span>
                    <Input
                      type="number"
                      min={0}
                      placeholder="Units"
                      value={vals.capacity}
                      onChange={(e) =>
                        setStockMap((m) => ({
                          ...m,
                          [key]: { ...m[key], capacity: Number(e.target.value) || 0 },
                        }))
                      }
                    />
                    <Input
                      type="number"
                      min={1}
                      placeholder="Price ₹"
                      value={vals.price}
                      onChange={(e) =>
                        setStockMap((m) => ({
                          ...m,
                          [key]: { ...m[key], price: Number(e.target.value) || 1 },
                        }))
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? 'Saving Drop...' : 'Save Limited Edition'}
          </Button>
        </form>
      )}

      {removeId && (
        <ConfirmDialog
          title="Remove Limited Edition Drop"
          description="Delete this drop and return the product to the standard storefront catalogue?"
          confirmLabel="Remove Drop"
          destructive
          onConfirm={handleRemove}
          onCancel={() => setRemoveId(null)}
        />
      )}
      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
