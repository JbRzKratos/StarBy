import { useEffect, useState } from 'react';
import { Plus, TrashBin } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AdminToast, useToast } from '@/components/ui/toast';

export function SettingsPage() {
  const { toast, show, dismiss } = useToast();
  const [form, setForm] = useState({
    id: 'singleton',
    storeName: 'Fregoro Studios',
    contactEmail: 'hello@fregorostudios.com',
    taxRate: 0,
  });
  const [zones, setZones] = useState<any[]>([]);
  const [newZone, setNewZone] = useState({ name: '', states: '', rateType: 'flat', rateValue: 0 });
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const res = await adminApi.getSettings();
      if (res.settings) setForm(res.settings);
      setZones(res.shippingZones || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSaveSettings() {
    setSaving(true);
    try {
      await adminApi.updateSettings(form);
      show('Settings saved successfully', 'success');
    } catch {
      show('Error saving settings', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddZone(e: React.FormEvent) {
    e.preventDefault();
    if (!newZone.name.trim()) return;
    try {
      await adminApi.createShippingZone({
        name: newZone.name,
        states: newZone.states
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        rateType: newZone.rateType,
        rateValue: Number(newZone.rateValue) || 0,
      });
      setNewZone({ name: '', states: '', rateType: 'flat', rateValue: 0 });
      await load();
      show('Shipping zone created', 'success');
    } catch {
      show('Failed creating zone', 'error');
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">Store Settings</h1>
        <p className="font-mono text-sm text-[#8C8C96] mt-1">
          Global configurations & regional shipping rates for Fregoro Studios
        </p>
      </div>

      <div className="bg-[#1A1A1E] rounded-xl border border-white/10 p-6 space-y-5">
        <h2 className="font-mono text-xs uppercase tracking-widest text-white border-b border-white/10 pb-3">
          General Information
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase text-[#8C8C96]">Store Name</label>
            <Input value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase text-[#8C8C96]">Contact Email</label>
            <Input
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase text-[#8C8C96]">Tax Rate (%)</label>
            <Input
              type="number"
              value={form.taxRate}
              onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
        <Button onClick={handleSaveSettings} disabled={saving}>
          {saving ? 'Saving…' : 'Save Settings'}
        </Button>
      </div>

      <div className="bg-[#1A1A1E] rounded-xl border border-white/10 p-6 space-y-5">
        <h2 className="font-mono text-xs uppercase tracking-widest text-white border-b border-white/10 pb-3">
          Shipping Zones
        </h2>
        <form onSubmit={handleAddZone} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <Input
            placeholder="Zone Name (e.g. South India)"
            value={newZone.name}
            onChange={(e) => setNewZone({ ...newZone, name: e.target.value })}
          />
          <Input
            placeholder="States (KA, TN, KL)"
            value={newZone.states}
            onChange={(e) => setNewZone({ ...newZone, states: e.target.value })}
          />
          <Input
            type="number"
            placeholder="Rate (₹)"
            value={newZone.rateValue}
            onChange={(e) => setNewZone({ ...newZone, rateValue: Number(e.target.value) || 0 })}
          />
          <Button type="submit" size="sm" variant="secondary">
            <Plus className="w-3.5 h-3.5" /> Add Zone
          </Button>
        </form>

        <div className="space-y-2.5">
          {zones.map((z) => (
            <div
              key={z.id}
              className="flex justify-between items-center p-3.5 border border-white/10 rounded-lg bg-black/25 text-xs font-mono"
            >
              <div>
                <p className="text-white font-semibold">{z.name}</p>
                <p className="text-[#8C8C96] mt-0.5">{(z.states || []).join(', ') || 'All regions'}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-bold text-white">
                  {z.rateType === 'percentage' ? `${z.rateValue}%` : `₹${z.rateValue}`}
                </span>
                <button
                  onClick={async () => {
                    await adminApi.deleteShippingZone(z.id);
                    await load();
                  }}
                  className="text-red-400 hover:text-red-300 cursor-pointer"
                >
                  <TrashBin className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {zones.length === 0 && (
            <p className="text-xs font-mono text-[#8C8C96]">No shipping zones configured yet.</p>
          )}
        </div>
      </div>

      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
