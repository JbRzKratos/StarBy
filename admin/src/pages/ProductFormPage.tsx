import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, TrashBin, PencilToSquare } from '@gravity-ui/icons';
import { adminApi, type AdminUser } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { AdminToast, useToast } from '@/components/ui/toast';

export function ProductFormPage({
  mode,
  currentUser,
}: {
  mode: 'create' | 'edit';
  currentUser: AdminUser;
}) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast, show, dismiss } = useToast();
  const [categories, setCategories] = useState<Array<{ slug: string; name: string }>>([]);
  const [variants, setVariants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    categorySlug: 'tees',
    basePrice: 699,
    tagline: '',
    description: '',
    customizable: false,
    featured: false,
    tagsText: '',
    sizesText: 'S, M, L, XL, XXL',
  });

  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [variantDraft, setVariantDraft] = useState({
    name: '',
    color: 'Black',
    colorHex: '#121214',
    price: 699,
    stockQuantity: 100,
    reorderThreshold: 5,
    inStock: true,
    imagesInput: '',
  });

  useEffect(() => {
    async function init() {
      try {
        if (mode === 'edit' && id) {
          const res = await adminApi.getProduct(id);
          setCategories(res.categories || []);
          const p = res.product;
          setVariants(p.variants || []);
          setForm({
            name: p.name || '',
            slug: p.slug || '',
            categorySlug: p.categorySlug || 'tees',
            basePrice: p.basePrice ?? 0,
            tagline: p.tagline || '',
            description: p.description || '',
            customizable: Boolean(p.customizable),
            featured: Boolean(p.featured),
            tagsText: Array.isArray(p.tags) ? p.tags.join(', ') : '',
            sizesText: Array.isArray(p.sizes) ? p.sizes.join(', ') : '',
          });
        } else {
          const res = await adminApi.getCategories();
          setCategories((res.categories || []).map((c: any) => ({ slug: c.slug, name: c.name })));
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    void init();
  }, [mode, id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        categorySlug: form.categorySlug,
        basePrice: Number(form.basePrice),
        tagline: form.tagline,
        description: form.description,
        customizable: form.customizable,
        featured: form.featured,
        tags: form.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        sizes: form.sizesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (mode === 'create') {
        await adminApi.createProduct(payload);
        show('Product created', 'success');
        navigate('/products');
      } else if (id) {
        await adminApi.updateProduct(id, payload);
        show('Changes saved', 'success');
      }
    } catch (err: any) {
      show(err?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveVariant() {
    if (!id) return;
    const payload = {
      name: variantDraft.name,
      color: variantDraft.color,
      colorHex: variantDraft.colorHex,
      price: Number(variantDraft.price),
      stockQuantity: Number(variantDraft.stockQuantity),
      reorderThreshold: Number(variantDraft.reorderThreshold),
      inStock: variantDraft.inStock,
      images: variantDraft.imagesInput
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    try {
      if (editingVariantId === 'new') {
        const res: any = await adminApi.createVariant(id, payload);
        setVariants((prev) => [...prev, res.variant]);
      } else if (editingVariantId) {
        const res: any = await adminApi.updateVariant(editingVariantId, payload);
        setVariants((prev) => prev.map((v) => (v.id === editingVariantId ? res.variant : v)));
      }
      setEditingVariantId(null);
      show('Variant saved', 'success');
    } catch (err: any) {
      show(err?.message || 'Variant save failed', 'error');
    }
  }

  async function handleDeleteVariant(variantId: string) {
    try {
      await adminApi.deleteVariant(variantId);
      setVariants((prev) => prev.filter((v) => v.id !== variantId));
      show('Variant deleted', 'success');
    } catch {
      show('Failed deleting variant', 'error');
    }
  }

  if (loading) return <div className="p-8 font-mono text-sm text-[#8C8C96]">Loading product editor...</div>;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/products" className="p-2 rounded-lg bg-white/5 border border-white/10 text-slate-300">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-xl font-bold text-white font-display">
          {mode === 'create' ? 'New Product' : `Edit: ${form.name}`}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-[#1A1A1E] border border-white/10 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-[#8C8C96]">Product Name</label>
            <Input
              required
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((f) => ({
                  ...f,
                  name,
                  slug:
                    mode === 'create'
                      ? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
                      : f.slug,
                }));
              }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-[#8C8C96]">Slug</label>
            <Input required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-[#8C8C96]">Category</label>
            <select
              value={form.categorySlug}
              onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
              className="w-full h-9 rounded-lg border border-white/15 bg-black/25 px-3 text-sm text-white"
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({c.slug})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-[#8C8C96]">Base Price (₹)</label>
            <Input
              type="number"
              disabled={!currentUser.isAdmin}
              value={form.basePrice}
              onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) || 0 })}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-mono text-[#8C8C96]">Tagline</label>
          <Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-mono text-[#8C8C96]">Description</label>
          <Textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-[#8C8C96]">Sizes (comma-separated)</label>
            <Input value={form.sizesText} onChange={(e) => setForm({ ...form, sizesText: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-[#8C8C96]">Tags (comma-separated)</label>
            <Input value={form.tagsText} onChange={(e) => setForm({ ...form, tagsText: e.target.value })} />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-1 text-xs font-mono text-slate-300">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.customizable}
              onChange={(e) => setForm({ ...form, customizable: e.target.checked })}
            />
            Customizable in Studio
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            />
            Featured Product
          </label>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : mode === 'create' ? 'Create Product' : 'Save Changes'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => navigate('/products')}>
            Cancel
          </Button>
        </div>
      </form>

      {/* Variants Manager (Edit mode) */}
      {mode === 'edit' && (
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-mono font-bold uppercase text-white">
              Variants ({variants.length})
            </h2>
            {currentUser.isAdmin && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditingVariantId('new');
                  setVariantDraft({
                    name: 'Default',
                    color: 'Black',
                    colorHex: '#121214',
                    price: form.basePrice,
                    stockQuantity: 100,
                    reorderThreshold: 5,
                    inStock: true,
                    imagesInput: '',
                  });
                }}
              >
                <Plus className="w-3.5 h-3.5" /> Add Variant
              </Button>
            )}
          </div>

          <div className="space-y-3">
            {variants.map((v) => (
              <div
                key={v.id}
                className="p-3.5 rounded-lg bg-black/25 border border-white/10 flex items-center justify-between gap-3 text-xs font-mono"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-5 h-5 rounded-full border border-white/20"
                    style={{ backgroundColor: v.colorHex }}
                  />
                  <div>
                    <p className="font-semibold text-white">{v.name}</p>
                    <p className="text-[#8C8C96]">
                      {v.color} · {formatINR(v.price)} · Stock: {v.stockQuantity}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVariantId(v.id);
                      setVariantDraft({
                        name: v.name,
                        color: v.color,
                        colorHex: v.colorHex,
                        price: v.price,
                        stockQuantity: v.stockQuantity,
                        reorderThreshold: v.reorderThreshold,
                        inStock: v.inStock,
                        imagesInput: Array.isArray(v.images) ? v.images.join('\n') : '',
                      });
                    }}
                    className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <PencilToSquare className="w-3.5 h-3.5" />
                  </button>
                  {currentUser.isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDeleteVariant(v.id)}
                      className="p-1.5 text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      <TrashBin className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {editingVariantId && (
            <div className="p-4 rounded-xl bg-black/40 border border-[#3B5EFF]/40 space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase text-white">
                {editingVariantId === 'new' ? 'New Variant' : 'Edit Variant'}
              </h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <Input
                  placeholder="Variant Name"
                  value={variantDraft.name}
                  onChange={(e) => setVariantDraft({ ...variantDraft, name: e.target.value })}
                />
                <Input
                  placeholder="Color Name"
                  value={variantDraft.color}
                  onChange={(e) => setVariantDraft({ ...variantDraft, color: e.target.value })}
                />
                <Input
                  type="color"
                  value={variantDraft.colorHex}
                  onChange={(e) => setVariantDraft({ ...variantDraft, colorHex: e.target.value })}
                />
                <Input
                  type="number"
                  placeholder="Price"
                  value={variantDraft.price}
                  onChange={(e) => setVariantDraft({ ...variantDraft, price: Number(e.target.value) || 0 })}
                />
                <Input
                  type="number"
                  placeholder="Stock Quantity"
                  value={variantDraft.stockQuantity}
                  onChange={(e) =>
                    setVariantDraft({ ...variantDraft, stockQuantity: Number(e.target.value) || 0 })
                  }
                />
                <Input
                  type="number"
                  placeholder="Reorder Threshold"
                  value={variantDraft.reorderThreshold}
                  onChange={(e) =>
                    setVariantDraft({ ...variantDraft, reorderThreshold: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <Textarea
                rows={3}
                placeholder={'Variant Images (one URL per line)\nhttps://.../front.webp'}
                value={variantDraft.imagesInput}
                onChange={(e) => setVariantDraft({ ...variantDraft, imagesInput: e.target.value })}
              />
              <div className="flex gap-2">
                <Button type="button" size="sm" onClick={handleSaveVariant}>
                  Save Variant
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setEditingVariantId(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
