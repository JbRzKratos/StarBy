import { useState, useEffect, useCallback } from 'react';
import { HardDrive, ArrowsRotateRight, ArrowDownToLine, TrashBin, Database } from '@gravity-ui/icons';
import { adminApi, getApiBase, getAuthToken } from '@/lib/api';
import { ConfirmDialog } from './ui/alert-dialog';
import { AdminToast, useToast } from './ui/toast';

interface StorageData {
  r2: { usedBytes: number; totalBytes: number; percentage: number; fileCount?: number };
  supabase: { usedBytes: number; totalBytes: number; percentage: number };
}

function formatBytes(bytes: number, decimals = 2) {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function StorageWidget() {
  const [data, setData] = useState<StorageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isClearing, setIsClearing] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const { toast, show, dismiss } = useToast();

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getStorageStats();
      setData(res as StorageData);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  async function handleDownload(target: 'r2' | 'supabase') {
    try {
      const token = getAuthToken();
      const res = await fetch(`${getApiBase()}/api/admin/storage/download?target=${target}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `starby_${target}_backup.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      show('Backup archive downloaded', 'success');
    } catch {
      show('Could not download backup archive', 'error');
    }
  }

  async function handleClearR2() {
    setIsClearing(true);
    try {
      await adminApi.clearStorage();
      show('Temporary storage cleared', 'success');
      await fetchStats();
    } catch (err: any) {
      show(err?.message || 'Failed to clear storage', 'error');
    } finally {
      setIsClearing(false);
      setShowClearConfirm(false);
    }
  }

  const r2Stats = data?.r2 || { usedBytes: 0, totalBytes: 10 * 1024 ** 3, percentage: 0.1, fileCount: 0 };
  const dbStats = data?.supabase || { usedBytes: 1024 * 1024, totalBytes: 500 * 1024 ** 2, percentage: 0.2 };

  return (
    <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 shadow-lg">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#3B5EFF]/15 border border-[#3B5EFF]/30 flex items-center justify-center text-[#3B5EFF]">
            <HardDrive className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Storage & Infrastructure</h3>
            <p className="text-xs text-[#8C8C96] font-mono">Database & R2 Asset Allocation</p>
          </div>
        </div>
        <button
          onClick={fetchStats}
          disabled={loading}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors cursor-pointer"
          title="Refresh usage"
        >
          <ArrowsRotateRight className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Database Card */}
        <div className="bg-black/30 rounded-lg p-4 border border-white/10">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-slate-200 font-semibold flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              PGlite / Postgres DB
            </span>
            <span className="text-emerald-400 font-mono text-xs font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              {dbStats.percentage}% used
            </span>
          </div>
          <div className="flex justify-between items-baseline mb-2">
            <span className="text-white font-mono text-base font-bold">{formatBytes(dbStats.usedBytes)}</span>
            <span className="text-slate-400 font-mono text-xs">limit: {formatBytes(dbStats.totalBytes)}</span>
          </div>
          <p className="text-[11px] font-mono text-slate-400 mb-3">
            Exact: {dbStats.usedBytes.toLocaleString()} bytes
          </p>
          <div className="w-full h-2.5 bg-black/60 rounded-full overflow-hidden border border-white/10 mb-4">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-700"
              style={{ width: `${Math.max(dbStats.percentage, 1.5)}%` }}
            />
          </div>
          <div className="flex justify-end">
            <button
              onClick={() => handleDownload('supabase')}
              disabled={loading}
              className="py-1.5 px-3 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              Download Assets
            </button>
          </div>
        </div>

        {/* Cloudflare R2 Card */}
        <div className="bg-black/30 rounded-lg p-4 border border-white/10">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-slate-200 font-semibold flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#3B5EFF]" />
              Cloudflare R2 Bucket
            </span>
            <span className="text-blue-400 font-mono text-xs font-bold bg-[#3B5EFF]/10 px-2 py-0.5 rounded border border-[#3B5EFF]/20">
              {r2Stats.percentage}% used
            </span>
          </div>
          <div className="flex justify-between items-baseline mb-2">
            <span className="text-white font-mono text-base font-bold">{formatBytes(r2Stats.usedBytes)}</span>
            <span className="text-slate-400 font-mono text-xs">limit: {formatBytes(r2Stats.totalBytes)}</span>
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-3">
            <span>Exact: {r2Stats.usedBytes.toLocaleString()} bytes</span>
            {typeof r2Stats.fileCount === 'number' && (
              <span className="text-slate-300 font-medium">
                {r2Stats.fileCount} {r2Stats.fileCount === 1 ? 'file' : 'files'}
              </span>
            )}
          </div>
          <div className="w-full h-2.5 bg-black/60 rounded-full overflow-hidden border border-white/10 mb-4">
            <div
              className="h-full bg-gradient-to-r from-[#3B5EFF] to-[#8b5cf6] rounded-full transition-all duration-700"
              style={{ width: `${Math.max(r2Stats.percentage, 1.5)}%` }}
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              onClick={() => handleDownload('r2')}
              disabled={loading}
              className="py-1.5 px-3 bg-[#3B5EFF]/15 hover:bg-[#3B5EFF]/25 border border-[#3B5EFF]/30 text-blue-300 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              Download Assets
            </button>
            <button
              onClick={() => setShowClearConfirm(true)}
              disabled={loading || isClearing}
              className="py-1.5 px-3 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <TrashBin className="w-3.5 h-3.5" />
              Clear Storage
            </button>
          </div>
        </div>
      </div>

      {showClearConfirm && (
        <ConfirmDialog
          title="Clear Temporary Assets"
          description="Remove temporary uploaded design assets from local storage? This cannot be undone."
          confirmLabel="Clear Storage"
          destructive
          onConfirm={handleClearR2}
          onCancel={() => setShowClearConfirm(false)}
        />
      )}
      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
