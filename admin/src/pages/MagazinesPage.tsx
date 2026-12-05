import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, BookOpen } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export function MagazinesPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [catalogueCount, setCatalogueCount] = useState(0);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .getMagazines()
      .then((res) => {
        setTemplates(res.templates || []);
        setSavedCount(res.savedCount || 0);
        setCatalogueCount(res.catalogueCount || 0);
        setProjects(res.projects || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Magazine Templates & Orders</h1>
          <p className="text-sm text-[#8C8C96] mt-1">
            Templates saved from Magazine Builder are stored in the database and available in the storefront editor.
          </p>
        </div>
        <Button asChild>
          <Link to="/magazine-builder">
            <Plus className="w-4 h-4" /> Build a template
          </Link>
        </Button>
      </div>

      <div className="flex items-center gap-2 text-xs font-mono text-[#8C8C96]">
        <span className="rounded-full bg-white/5 border border-white/10 px-3 py-1">
          {savedCount} saved template{savedCount === 1 ? '' : 's'}
        </span>
        <span className="rounded-full bg-white/5 border border-white/10 px-3 py-1">
          {catalogueCount} built-in template{catalogueCount === 1 ? '' : 's'}
        </span>
        <span className="rounded-full bg-white/5 border border-white/10 px-3 py-1">
          {projects.length} customer projects
        </span>
      </div>

      {loading ? (
        <div className="p-10 text-center font-mono text-sm text-[#8C8C96]">Loading magazines...</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {templates.map((t) => (
            <div
              key={`${t.source}-${t.id}`}
              className="flex gap-4 rounded-xl border border-white/10 bg-[#1A1A1E] p-4"
            >
              <div className="relative h-28 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-white/5 border border-white/10">
                {t.coverImage ? (
                  <img src={t.coverImage} alt={t.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#8C8C96]">
                    <BookOpen className="w-6 h-6" />
                  </div>
                )}
              </div>
              <div className="flex flex-col justify-between min-w-0">
                <div>
                  <span className="inline-block text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#3B5EFF]/15 text-[#3B5EFF]">
                    {t.source} · {t.category}
                  </span>
                  <h3 className="font-semibold text-white text-sm mt-1 truncate">{t.name}</h3>
                  <p className="text-xs font-mono text-[#8C8C96] mt-0.5">{t.pageCount} pages</p>
                </div>
                <p className="font-mono font-bold text-sm text-white">{formatINR(t.price)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {projects.length > 0 && (
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-mono font-bold uppercase text-white">
            Saved Customer Magazine Projects
          </h2>
          <div className="space-y-2">
            {projects.map((p: any) => (
              <div
                key={p.magazineId}
                className="p-3 rounded-lg bg-black/25 border border-white/10 flex items-center justify-between text-xs font-mono"
              >
                <div>
                  <p className="font-semibold text-white">{p.title}</p>
                  <p className="text-[#8C8C96]">
                    {p.magazineId} · Template: {p.templateId}
                  </p>
                </div>
                <span className="text-[#8C8C96]">
                  {new Date(p.updatedAt).toLocaleDateString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
