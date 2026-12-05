import { useEffect, useState, useCallback } from 'react';
import {
  Magnifier,
  Envelope,
  Comment,
  ArrowsRotateRight,
  TrashBin,
  TriangleExclamation,
} from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { AdminToast, useToast } from '@/components/ui/toast';
import { ConfirmDialog } from '@/components/ui/alert-dialog';

interface ContactRow {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  subject: string;
  message: string;
  status: string;
  emailStatus: string;
  emailError?: string | null;
  createdAt: string;
}

export function ContactPage() {
  const { toast, show, dismiss } = useToast();
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getContactSubmissions();
      setRows(res.submissions || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = rows
    .filter((r) => filter === 'all' || r.status === filter)
    .filter((r) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q) ||
        r.message.toLowerCase().includes(q)
      );
    });

  async function handleStatusChange(id: string, status: string) {
    try {
      await adminApi.updateContactStatus(id, status);
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      show('Enquiry status updated', 'success');
    } catch {
      show('Failed to update status', 'error');
    }
  }

  async function handleRetryEmail(id: string) {
    setRetryingId(id);
    try {
      await adminApi.retryContactEmail(id);
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, emailStatus: 'sent', emailError: null } : r)));
      show('Email resent successfully', 'success');
    } catch {
      show('Retry failed', 'error');
    } finally {
      setRetryingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await adminApi.deleteContact(deleteId);
      setRows((prev) => prev.filter((r) => r.id !== deleteId));
      show('Enquiry deleted', 'success');
    } catch {
      show('Delete failed', 'error');
    } finally {
      setDeleteId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">Customer Enquiries</h1>
        <p className="text-sm text-[#8C8C96] font-mono mt-1">
          {rows.length} contact submissions · Manage status, email replies & WhatsApp outreach
        </p>
      </div>

      <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="relative flex-1 min-w-[240px]">
          <Magnifier className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C8C96]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search enquiries by name, email, subject…"
            className="w-full pl-9 pr-4 py-2 text-sm font-mono bg-black/25 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#3B5EFF]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'new', 'read', 'replied', 'closed'].map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase cursor-pointer ${
                filter === st
                  ? 'bg-[#3B5EFF] text-white font-semibold'
                  : 'bg-black/25 text-slate-400 border border-white/10 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center font-mono text-sm text-[#8C8C96]">Loading enquiries...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-10 text-center font-mono text-sm text-[#8C8C96]">
          No customer enquiries match your filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((sub) => {
            const isExpanded = expandedId === sub.id;
            const digits = (sub.phone || '').replace(/\D/g, '');
            const waUrl = digits
              ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(`Hi ${sub.name}, regarding your enquiry "${sub.subject}" on Fregoro Studios.`)}`
              : null;

            return (
              <div key={sub.id} className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white">{sub.subject}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/10 text-slate-300 uppercase">
                        {sub.status}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-[#8C8C96]">
                      {sub.name} · {sub.email} {sub.phone ? `· ${sub.phone}` : ''} ·{' '}
                      {new Date(sub.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={sub.status}
                      onChange={(e) => handleStatusChange(sub.id, e.target.value)}
                      className="bg-[#0E0E12] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-zinc-300 cursor-pointer"
                    >
                      <option value="new">Mark as New</option>
                      <option value="read">Mark as Read</option>
                      <option value="replied">Mark as Replied</option>
                      <option value="closed">Mark as Closed</option>
                    </select>

                    <a
                      href={`mailto:${sub.email}?subject=${encodeURIComponent(`Re: ${sub.subject} — Fregoro Studios`)}`}
                      className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5"
                    >
                      <Envelope className="w-3.5 h-3.5" /> Reply
                    </a>

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/30 rounded-xl text-xs font-semibold text-[#25D366] inline-flex items-center gap-1.5"
                      >
                        <Comment className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}

                    {sub.emailStatus !== 'sent' && (
                      <button
                        onClick={() => handleRetryEmail(sub.id)}
                        disabled={retryingId === sub.id}
                        className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs font-semibold text-amber-400 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowsRotateRight
                          className={`w-3.5 h-3.5 ${retryingId === sub.id ? 'animate-spin' : ''}`}
                        />
                        Retry Email
                      </button>
                    )}

                    <button
                      onClick={() => setDeleteId(sub.id)}
                      className="p-1.5 hover:bg-red-500/10 text-zinc-500 hover:text-red-400 rounded-lg cursor-pointer"
                      title="Delete enquiry"
                    >
                      <TrashBin className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/5">
                  <p className={`text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap ${!isExpanded ? 'line-clamp-3' : ''}`}>
                    {sub.message}
                  </p>
                  {sub.message.length > 200 && (
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : sub.id)}
                      className="text-xs font-semibold text-zinc-400 hover:text-white mt-2 cursor-pointer"
                    >
                      {isExpanded ? 'Show less' : 'Read full message'}
                    </button>
                  )}
                </div>

                {sub.emailError && (
                  <div className="mt-3 p-2.5 rounded-lg bg-red-500/5 border border-red-500/20 text-xs text-red-400 flex items-center gap-2">
                    <TriangleExclamation className="w-3.5 h-3.5 shrink-0" />
                    <span>Email Delivery Note: {sub.emailError}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {deleteId && (
        <ConfirmDialog
          title="Delete Enquiry"
          description="Permanently delete this customer enquiry?"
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
