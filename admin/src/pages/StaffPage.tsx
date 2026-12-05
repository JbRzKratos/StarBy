import { useEffect, useState, useCallback } from 'react';
import { Shield, Plus } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { AdminBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AdminToast, useToast } from '@/components/ui/toast';

export function StaffPage() {
  const { toast, show, dismiss } = useToast();
  const [staff, setStaff] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getStaff();
      setStaff(res.staff || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handlePromote(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      await adminApi.promoteStaff(email.trim());
      setEmail('');
      await load();
      show('Promoted user to STAFF', 'success');
    } catch (err: any) {
      show(err?.message || 'Promotion failed', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleRoleChange(id: string, role: 'CUSTOMER' | 'STAFF' | 'ADMIN') {
    try {
      await adminApi.setUserRole(id, role);
      await load();
      show('Role updated', 'success');
    } catch {
      show('Failed updating role', 'error');
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">Staff & Access Control</h1>
        <p className="text-sm font-mono text-[#8C8C96] mt-1">
          Manage staff operators and super-admin roles
        </p>
      </div>

      <form onSubmit={handlePromote} className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 flex flex-wrap gap-3 items-center">
        <Input
          type="email"
          required
          placeholder="Registered customer email to promote to STAFF…"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 min-w-[240px]"
        />
        <Button type="submit" disabled={busy} size="sm">
          <Plus className="w-4 h-4" /> Promote to Staff
        </Button>
      </form>

      <div className="bg-[#1A1A1E] border border-white/10 rounded-xl overflow-hidden">
        <table className="w-full text-left font-mono text-sm">
          <thead className="bg-[#121215] border-b border-white/10 text-xs text-slate-300 uppercase">
            <tr>
              <th className="px-6 py-4">Member</th>
              <th className="px-6 py-4">Role</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {staff.map((m) => (
              <tr key={m.id} className="hover:bg-white/5">
                <td className="px-6 py-4">
                  <p className="font-semibold text-white flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#3B5EFF]" />
                    {m.fullName}
                  </p>
                  <p className="text-xs text-[#8C8C96]">{m.email}</p>
                </td>
                <td className="px-6 py-4">
                  <AdminBadge variant={m.role === 'ADMIN' ? 'admin' : 'staff'} label={m.role} />
                </td>
                <td className="px-6 py-4 text-right">
                  <select
                    value={m.role}
                    onChange={(e) => handleRoleChange(m.id, e.target.value as any)}
                    className="bg-[#121215] border border-white/15 rounded-md px-2.5 py-1 text-xs text-white"
                  >
                    <option value="STAFF">STAFF</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="CUSTOMER">Demote to CUSTOMER</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
