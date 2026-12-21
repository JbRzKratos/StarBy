import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Magnifier,
  Plus,
  PencilToSquare,
  Check,
  Xmark,
  CircleDollar,
  Layers,
  TrashBin,
  ChevronDown,
  ChevronUp,
} from '@gravity-ui/icons';
import { adminApi, type AdminUser } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import { AdminBadge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { AdminToast, useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';

export const CUSTOMER_SELLING_CATEGORIES = [
  { id: 'tees', name: 'T-Shirts & Tees', icon: '👕', categorySlugs: ['tees', 'oversized-tees'], status: 'active' as const, badge: 'Selling Live', suggestedPrices: [699, 799, 899, 999, 1199] },
  { id: 'hoodies', name: 'Hoodies & Fleece', icon: '🧥', categorySlugs: ['hoodies'], status: 'active' as const, badge: 'Selling Live', suggestedPrices: [1499, 1799, 1999, 2299, 2499] },
  { id: 'magazine', name: 'Photo Magazine', icon: '📖', categorySlugs: ['magazine'], status: 'active' as const, badge: 'Selling Live', suggestedPrices: [1299, 1499, 1799, 1999] },
  { id: 'posters', name: 'Framed Art Posters', icon: '🖼️', categorySlugs: ['posters'], status: 'active' as const, badge: 'Selling Live', suggestedPrices: [20, 30, 40, 80, 129] },
  { id: 'split-posters', name: 'Split Posters', icon: '🧩', categorySlugs: ['split-posters'], status: 'active' as const, badge: 'Selling Live', suggestedPrices: [1299, 1499, 1899, 2299, 2799] },
  { id: 'wall-studio', name: 'Wall Studio Compositions', icon: '🏛️', categorySlugs: ['wall-studio'], status: 'active' as const, badge: 'Selling Live', suggestedPrices: [1499, 1999, 2499, 2999, 3999] },
  { id: 'mugs-cups', name: 'Cups & Mugs', icon: '☕', categorySlugs: ['mugs-cups'], status: 'coming-soon' as const, badge: 'Coming Soon', suggestedPrices: [349, 399, 449, 499, 599] },
  { id: 'skins', name: 'Device Skins', icon: '📱', categorySlugs: ['skins'], status: 'coming-soon' as const, badge: 'Coming Soon', suggestedPrices: [399, 499, 599, 699] },
  { id: 'stationery', name: 'Stationery & Journals', icon: '📓', categorySlugs: ['stationery'], status: 'coming-soon' as const, badge: 'Coming Soon', suggestedPrices: [449, 499, 599, 699] },
  { id: 'accessories', name: 'Accessories & Misc', icon: '🎒', categorySlugs: ['accessories', 'prints'], status: 'coming-soon' as const, badge: 'Coming Soon', suggestedPrices: [199, 299, 399, 499] },
];

export function ProductsPage({ currentUser }: { currentUser: AdminUser }) {
  const { toast, show, dismiss } = useToast();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Batch pricing
  const [batchCategory, setBatchCategory] = useState('tees');
  const [batchPrice, setBatchPrice] = useState('799');
  const [batchSyncVariants, setBatchSyncVariants] = useState(true);
  const [batchBusy, setBatchBusy] = useState(false);

  // Inline edits
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getProducts();
      setProducts(res.products || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const handler = () => void load();
    window.addEventListener('admin-refresh', handler);
    return () => window.removeEventListener('admin-refresh', handler);
  }, [load]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (selectedCat !== 'all') {
        const catMeta = CUSTOMER_SELLING_CATEGORIES.find((c) => c.id === selectedCat);
        const slugs = catMeta ? catMeta.categorySlugs : [selectedCat];
        if (!slugs.includes(p.categorySlug)) return false;
      }
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.categorySlug.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCat, search]);

  async function handleSavePrice(productId: string) {
    const val = Number(priceDraft);
    if (!Number.isFinite(val) || val < 0) return;
    try {
      await adminApi.updateProductPrice(productId, val, true);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? {
                ...p,
                basePrice: Math.round(val),
                variants: (p.variants || []).map((v: any) => ({ ...v, price: Math.round(val) })),
              }
            : p,
        ),
      );
      setEditingPriceId(null);
      show('Price updated & synced', 'success');
    } catch (err: any) {
      show(err?.message || 'Price update failed', 'error');
    }
  }

  async function handleSaveName(productId: string) {
    if (!nameDraft.trim()) return;
    try {
      await adminApi.updateProductName(productId, nameDraft.trim());
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, name: nameDraft.trim() } : p)),
      );
      setEditingNameId(null);
      show('Product title updated', 'success');
    } catch (err: any) {
      show(err?.message || 'Name update failed', 'error');
    }
  }

  async function handleBatchPrice() {
    const val = Number(batchPrice);
    if (!Number.isFinite(val) || val < 0) return;
    setBatchBusy(true);
    try {
      const res: any = await adminApi.batchUpdatePrice(batchCategory, val, batchSyncVariants);
      await load();
      show(`Updated ${res.count || ''} products to ${formatINR(val)}`, 'success');
    } catch (err: any) {
      show(err?.message || 'Batch pricing failed', 'error');
    } finally {
      setBatchBusy(false);
    }
  }

  async function handleToggleVariantStock(variantId: string, productId: string, nextInStock: boolean) {
    try {
      await adminApi.updateVariantStock(variantId, { inStock: nextInStock });
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? {
                ...p,
                variants: (p.variants || []).map((v: any) =>
                  v.id === variantId ? { ...v, inStock: nextInStock } : v,
                ),
              }
            : p,
        ),
      );
      show('Variant availability updated', 'success');
    } catch {
      show('Failed updating variant stock', 'error');
    }
  }

  async function handleDeleteProduct() {
    if (!deleteId) return;
    try {
      await adminApi.deleteProduct(deleteId);
      setProducts((prev) => prev.filter((p) => p.id !== deleteId));
      show('Product deleted', 'success');
    } catch (err: any) {
      show(err?.message || 'Failed deleting product', 'error');
    } finally {
      setDeleteId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Products & Pricing</h1>
          <p className="text-sm text-[#8C8C96] font-mono mt-1">
            {products.length} products in catalogue · Inline stock, title & super-admin pricing controls
          </p>
        </div>
        {currentUser.isAdmin && (
          <Button asChild>
            <Link to="/products/new">
              <Plus className="w-4 h-4" /> Add Product
            </Link>
          </Button>
        )}
      </div>

      {/* Category Filter Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-6 gap-2.5">
        <button
          onClick={() => setSelectedCat('all')}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            selectedCat === 'all'
              ? 'bg-[#3B5EFF]/15 border-[#3B5EFF] text-white'
              : 'bg-[#1A1A1E] border-white/10 text-slate-300 hover:border-white/25'
          }`}
        >
          <p className="text-xs font-semibold">All Products</p>
          <p className="text-[11px] font-mono text-[#8C8C96] mt-0.5">{products.length} items</p>
        </button>
        {CUSTOMER_SELLING_CATEGORIES.map((c) => {
          const count = products.filter((p) => c.categorySlugs.includes(p.categorySlug)).length;
          return (
            <button
              key={c.id}
              onClick={() => setSelectedCat(c.id)}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                selectedCat === c.id
                  ? 'bg-[#3B5EFF]/15 border-[#3B5EFF] text-white'
                  : 'bg-[#1A1A1E] border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              <p className="text-xs font-semibold truncate">
                {c.icon} {c.name}
              </p>
              <p className="text-[11px] font-mono text-[#8C8C96] mt-0.5">
                {count} · {c.badge}
              </p>
            </button>
          );
        })}
      </div>

      {/* Batch Category Pricing (Admin Only) */}
      {currentUser.isAdmin && (
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4 flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-mono uppercase text-[#8C8C96] flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#3B5EFF]" /> Batch Category
            </label>
            <select
              value={batchCategory}
              onChange={(e) => setBatchCategory(e.target.value)}
              className="bg-[#121215] border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white"
            >
              {CUSTOMER_SELLING_CATEGORIES.map((c) => (
                <option key={c.id} value={c.categorySlugs[0]}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-mono uppercase text-[#8C8C96] flex items-center gap-1">
              <CircleDollar className="w-3.5 h-3.5 text-emerald-400" /> Base Price (₹)
            </label>
            <input
              type="number"
              value={batchPrice}
              onChange={(e) => setBatchPrice(e.target.value)}
              className="w-28 bg-black/25 border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-mono text-slate-300 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={batchSyncVariants}
              onChange={(e) => setBatchSyncVariants(e.target.checked)}
            />
            Sync all variants
          </label>
          <Button onClick={handleBatchPrice} disabled={batchBusy} size="sm">
            {batchBusy ? 'Applying...' : 'Apply Category Price'}
          </Button>
        </div>
      )}

      {/* Search */}
      <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4">
        <div className="relative max-w-md">
          <Magnifier className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C8C96]" />
          <input
            type="text"
            placeholder="Search by product name, slug, or category…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm font-mono bg-black/25 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#3B5EFF]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#1A1A1E] border border-white/10 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-sm">
            <thead className="bg-[#121215] border-b border-white/10 text-xs text-slate-300 uppercase">
              <tr>
                <th className="px-4 py-3.5">Product</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Base Price</th>
                <th className="px-4 py-3.5">Variants</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-[#8C8C96]">
                    Loading catalogue...
                  </td>
                </tr>
              ) : (
                (showAll ? filtered : filtered.slice(0, 100)).map((p) => {
                  const expanded = expandedId === p.id;
                  return (
                    <React.Fragment key={p.id}>
                      <tr className="hover:bg-white/5 transition-colors">
                        <td className="px-4 py-3.5">
                          {editingNameId === p.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                value={nameDraft}
                                onChange={(e) => setNameDraft(e.target.value)}
                                className="bg-black/40 border border-[#3B5EFF] rounded px-2 py-1 text-xs text-white"
                              />
                              <button onClick={() => handleSaveName(p.id)} className="text-emerald-400 p-1 cursor-pointer">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => setEditingNameId(null)} className="text-slate-400 p-1 cursor-pointer">
                                <Xmark className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div>
                                <p className="font-semibold text-white">{p.name}</p>
                                <p className="text-[11px] text-[#8C8C96]">{p.slug}</p>
                              </div>
                              <button
                                onClick={() => {
                                  setEditingNameId(p.id);
                                  setNameDraft(p.name);
                                }}
                                className="text-slate-500 hover:text-white p-1 cursor-pointer"
                                title="Quick rename"
                              >
                                <PencilToSquare className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-300">{p.categorySlug}</td>
                        <td className="px-4 py-3.5">
                          {editingPriceId === p.id && currentUser.isAdmin ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                value={priceDraft}
                                onChange={(e) => setPriceDraft(e.target.value)}
                                className="w-20 bg-black/40 border border-[#3B5EFF] rounded px-2 py-1 text-xs text-white"
                              />
                              <button onClick={() => handleSavePrice(p.id)} className="text-emerald-400 p-1 cursor-pointer">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => setEditingPriceId(null)} className="text-slate-400 p-1 cursor-pointer">
                                <Xmark className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              disabled={!currentUser.isAdmin}
                              onClick={() => {
                                setEditingPriceId(p.id);
                                setPriceDraft(String(p.basePrice));
                              }}
                              className="font-bold text-white hover:text-[#3B5EFF] disabled:hover:text-white cursor-pointer"
                            >
                              {formatINR(p.basePrice)}
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            onClick={() => setExpandedId(expanded ? null : p.id)}
                            className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white cursor-pointer"
                          >
                            {(p.variants || []).length} variants{' '}
                            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-right space-x-3">
                          <Link
                            to={`/products/${p.id}/edit`}
                            className="text-xs text-[#3B5EFF] hover:underline font-semibold"
                          >
                            Edit
                          </Link>
                          {currentUser.isAdmin && (
                            <button
                              onClick={() => setDeleteId(p.id)}
                              className="text-xs text-red-400 hover:underline cursor-pointer"
                            >
                              <TrashBin className="w-3.5 h-3.5 inline" />
                            </button>
                          )}
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="bg-black/30">
                          <td colSpan={5} className="px-6 py-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                              {(p.variants || []).map((v: any) => (
                                <div
                                  key={v.id}
                                  className="p-3 rounded-lg bg-[#121215] border border-white/10 flex items-center justify-between gap-2"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                                      style={{ backgroundColor: v.colorHex || '#0E0E0F' }}
                                    />
                                    <div className="min-w-0">
                                      <p className="font-semibold text-white truncate">{v.name}</p>
                                      <p className="text-[#8C8C96]">
                                        {formatINR(v.price)} · Qty {v.stockQuantity}
                                      </p>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => handleToggleVariantStock(v.id, p.id, !v.inStock)}
                                    className="cursor-pointer"
                                  >
                                    <AdminBadge
                                      variant={v.inStock ? 'active' : 'out-of-stock'}
                                      label={v.inStock ? 'In Stock' : 'Out'}
                                    />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {!showAll && filtered.length > 100 && (
          <div className="px-4 py-2.5 border-t border-white/10 text-xs font-mono text-[#8C8C96] flex items-center justify-between gap-4">
            <span>Showing first 100 of {filtered.length} matching products. Refine search or show all.</span>
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="text-[#3B5EFF] hover:underline font-semibold cursor-pointer"
            >
              Show All ({filtered.length})
            </button>
          </div>
        )}
      </div>

      {deleteId && (
        <ConfirmDialog
          title="Delete Product"
          description="Delete this product and all of its variants permanently?"
          confirmLabel="Delete Product"
          destructive
          onConfirm={handleDeleteProduct}
          onCancel={() => setDeleteId(null)}
        />
      )}
      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
