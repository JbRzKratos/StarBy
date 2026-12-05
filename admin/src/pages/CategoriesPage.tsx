import React, { useEffect, useState, useCallback } from 'react';
import { Plus } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { AdminToast, useToast } from '@/components/ui/toast';

export function CategoriesPage() {
  const { toast, show, dismiss } = useToast();
  const [cats, setCats] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    slug: '',
    tagline: '',
    description: '',
    gradient: 'from-zinc-700 to-zinc-900',
  });

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getCategories();
      setCats(res.categories || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSave() {
    try {
      if (editId) {
        await adminApi.updateCategory(editId, form);
        show('Category updated', 'success');
      } else {
        await adminApi.createCategory(form);
        show('Category created', 'success');
      }
      setEditId(null);
      setShowCreate(false);
      await load();
    } catch (err: any) {
      show(err?.message || 'Save failed', 'error');
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await adminApi.deleteCategory(deleteId);
      setCats((prev) => prev.filter((c) => c.id !== deleteId));
      show('Category deleted', 'success');
    } catch (err: any) {
      show(err?.message || 'Cannot delete category', 'error');
    } finally {
      setDeleteId(null);
    }
  }

  const formPanel = (
    <div className="bg-[#16161A] border border-white/10 rounded-xl p-5 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          placeholder="Category Name"
          value={form.name}
          onChange={(e) =>
            setForm({
              ...form,
              name: e.target.value,
              slug: editId
                ? form.slug
                : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
            })
          }
        />
        <Input
          placeholder="slug"
          disabled={Boolean(editId)}
          value={form.slug}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
        />
        <Input
          placeholder="Tagline"
          value={form.tagline}
          onChange={(e) => setForm({ ...form, tagline: e.target.value })}
        />
        <Input
          placeholder="Gradient"
          value={form.gradient}
          onChange={(e) => setForm({ ...form, gradient: e.target.value })}
        />
      </div>
      <Input
        placeholder="Description"
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
      />
      <div className="flex gap-2">
        <Button size="sm" onClick={handleSave} disabled={!form.name}>
          Save
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setEditId(null);
            setShowCreate(false);
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Categories Manager</h1>
          <p className="text-sm text-[#8C8C96] font-mono mt-1">{cats.length} categories</p>
        </div>
        <Button
          onClick={() => {
            setEditId(null);
            setForm({ name: '', slug: '', tagline: '', description: '', gradient: 'from-zinc-700 to-zinc-900' });
            setShowCreate(true);
          }}
        >
          <Plus className="w-4 h-4" /> Add Category
        </Button>
      </div>

      {showCreate && formPanel}

      <div className="bg-[#1A1A1E] border border-white/10 rounded-xl overflow-hidden">
        <table className="w-full text-left font-mono text-sm">
          <thead className="bg-[#121215] border-b border-white/10 text-xs text-slate-300 uppercase">
            <tr>
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Tagline</th>
              <th className="px-6 py-4 text-center">Products</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {cats.map((c) => (
              <React.Fragment key={c.id}>
                <tr className="hover:bg-white/5">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-white">{c.name}</p>
                    <p className="text-xs text-[#8C8C96]">{c.slug}</p>
                  </td>
                  <td className="px-6 py-4 text-slate-300">{c.tagline}</td>
                  <td className="px-6 py-4 text-center">{c.productCount}</td>
                  <td className="px-6 py-4 text-right space-x-4 text-xs">
                    <button
                      onClick={() => {
                        setShowCreate(false);
                        setEditId(c.id);
                        setForm({
                          name: c.name,
                          slug: c.slug,
                          tagline: c.tagline,
                          description: c.description,
                          gradient: c.gradient,
                        });
                      }}
                      className="text-[#3B5EFF] uppercase hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteId(c.id)}
                      className="text-red-400 uppercase hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
                {editId === c.id && (
                  <tr>
                    <td colSpan={4} className="px-6 py-4 bg-black/25">
                      {formPanel}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {deleteId && (
        <ConfirmDialog
          title="Delete Category"
          description="Are you sure? Deletion fails if products are still assigned."
          confirmLabel="Delete"
          destructive
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
        />
      )}
      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
