import * as React from 'react';
import {
  Box,
  MapPin,
  Sparkles,
  ArrowRight,
  TrashBin,
  CircleCheck,
  Person,
  Plus,
} from '@gravity-ui/icons';
import { api, formatMoney, type AuthUser } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

type AccountTab = 'overview' | 'orders' | 'addresses' | 'designs' | 'bulk-orders';

const NAV_TABS: Array<{ id: AccountTab; label: string; href: string }> = [
  { id: 'overview', label: 'Overview', href: '/account' },
  { id: 'orders', label: 'Orders', href: '/account/orders' },
  { id: 'addresses', label: 'Addresses', href: '/account/addresses' },
  { id: 'designs', label: 'Saved Designs', href: '/account/designs' },
  { id: 'bulk-orders', label: 'Bulk Requests', href: '/account/bulk-orders' },
];

export function AccountDashboardIsland({ activeTab }: { activeTab: AccountTab }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [orders, setOrders] = React.useState<any[]>([]);
  const [addresses, setAddresses] = React.useState<any[]>([]);
  const [designs, setDesigns] = React.useState<any[]>([]);
  const [bulkRequests, setBulkRequests] = React.useState<any[]>([]);

  const [newAddr, setNewAddr] = React.useState({
    label: 'Home',
    name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zip: '',
  });
  const [addrSaving, setAddrSaving] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const me = await api.getMe();
      setUser(me.user);

      const [ordRes, desRes, blkRes] = await Promise.all([
        api.getAccountOrders().catch(() => ({ orders: [] })),
        api.getSavedDesigns().catch(() => ({ designs: [] })),
        api.getBulkOrders().catch(() => ({ requests: [] })),
      ]);
      setOrders(ordRes.orders || []);
      setDesigns(desRes.designs || []);
      setBulkRequests(blkRes.requests || []);

      if (me.user) {
        const addrRes = await api.getAddresses().catch(() => ({ addresses: [] }));
        setAddresses(addrRes.addresses || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLogout = async () => {
    await api.logout();
    window.location.href = '/login';
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrSaving(true);
    try {
      await api.createAddress(newAddr);
      setNewAddr({ label: 'Home', name: '', phone: '', street: '', city: '', state: '', zip: '' });
      const res = await api.getAddresses();
      setAddresses(res.addresses || []);
    } finally {
      setAddrSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-bone pt-32 pb-20">
      <div className="section-container max-w-6xl space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <span className="font-mono text-xs text-[#ED9518] uppercase tracking-[0.25em] font-bold block mb-2">
              Member Portal
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-bone">
              {user ? `Hello, ${user.fullName || user.email.split('@')[0]}` : 'Guest Session'}
            </h1>
            <p className="font-mono text-xs text-ash mt-1">
              {user ? user.email : 'Sign in to sync addresses and orders across devices.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <Button variant="outline" onClick={handleLogout}>
                Sign Out
              </Button>
            ) : (
              <a href="/login">
                <Button>
                  <Person className="h-4 w-4" />
                  Sign In
                </Button>
              </a>
            )}
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="flex flex-wrap gap-2">
          {NAV_TABS.map((t) => (
            <a
              key={t.id}
              href={t.href}
              className={`px-4 py-2 rounded-xl font-mono text-xs uppercase tracking-wider transition-all ${
                activeTab === t.id
                  ? 'bg-cobalt text-bone font-bold'
                  : 'bg-graphite border border-smoke text-ash hover:text-bone'
              }`}
            >
              {t.label}
            </a>
          ))}
        </div>

        {loading ? (
          <div className="p-12 text-center font-mono text-xs uppercase text-ash bg-graphite/50 rounded-2xl border border-smoke">
            Loading account data...
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <a href="/account/orders" className="rounded-2xl border border-smoke bg-graphite/70 p-6 hover:border-cobalt transition-colors">
                  <Box className="h-6 w-6 text-cobalt mb-3" />
                  <div className="font-mono text-2xl font-bold text-bone">{orders.length}</div>
                  <div className="font-mono text-xs text-ash uppercase mt-1">Orders Placed</div>
                </a>
                <a href="/account/designs" className="rounded-2xl border border-smoke bg-graphite/70 p-6 hover:border-cobalt transition-colors">
                  <Sparkles className="h-6 w-6 text-[#ED9518] mb-3" />
                  <div className="font-mono text-2xl font-bold text-bone">{designs.length}</div>
                  <div className="font-mono text-xs text-ash uppercase mt-1">Saved Studio Designs</div>
                </a>
                <a href="/account/addresses" className="rounded-2xl border border-smoke bg-graphite/70 p-6 hover:border-cobalt transition-colors">
                  <MapPin className="h-6 w-6 text-emerald-400 mb-3" />
                  <div className="font-mono text-2xl font-bold text-bone">{addresses.length}</div>
                  <div className="font-mono text-xs text-ash uppercase mt-1">Saved Addresses</div>
                </a>
                <a href="/account/bulk-orders" className="rounded-2xl border border-smoke bg-graphite/70 p-6 hover:border-cobalt transition-colors">
                  <CircleCheck className="h-6 w-6 text-cobalt mb-3" />
                  <div className="font-mono text-2xl font-bold text-bone">{bulkRequests.length}</div>
                  <div className="font-mono text-xs text-ash uppercase mt-1">Bulk Inquiries</div>
                </a>
              </div>
            )}

            {(activeTab === 'orders' || activeTab === 'overview') && (
              <div className="space-y-4">
                <h2 className="font-display text-2xl font-bold text-bone">Recent Orders</h2>
                {orders.length === 0 ? (
                  <div className="rounded-2xl border border-smoke bg-graphite/40 p-8 text-center font-mono text-xs text-ash">
                    No orders found in this session yet.
                  </div>
                ) : (
                  orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-smoke bg-graphite/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-bone">
                            {ord.publicOrderId}
                          </span>
                          <Badge variant={ord.paymentStatus === 'paid' ? 'success' : 'ember'}>
                            {ord.orderStatus}
                          </Badge>
                        </div>
                        <p className="font-mono text-xs text-ash">
                          {ord.items?.length || 0} item(s) · Total: {formatMoney(ord.total)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <a href={`/account/orders/track?order_id=${encodeURIComponent(ord.publicOrderId)}`}>
                          <Button size="sm" variant="outline">Track</Button>
                        </a>
                        <a href={`/account/orders/invoice?id=${encodeURIComponent(ord.publicOrderId)}`}>
                          <Button size="sm">Invoice</Button>
                        </a>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'addresses' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="font-display text-2xl font-bold text-bone">Saved Addresses</h2>
                  {!user ? (
                    <div className="rounded-2xl border border-smoke bg-graphite/50 p-6 font-mono text-xs text-ash">
                      Please <a href="/login" className="text-cobalt underline">sign in</a> to save delivery addresses.
                    </div>
                  ) : addresses.length === 0 ? (
                    <div className="rounded-2xl border border-smoke bg-graphite/50 p-6 font-mono text-xs text-ash">
                      No saved addresses yet.
                    </div>
                  ) : (
                    addresses.map((addr) => (
                      <div key={addr.id} className="rounded-2xl border border-smoke bg-graphite/70 p-5 flex justify-between items-start gap-4">
                        <div className="space-y-1 font-mono text-xs">
                          <Badge>{addr.label}</Badge>
                          <div className="font-bold text-bone text-sm pt-1">{addr.name}</div>
                          <div className="text-pearl">{addr.street}</div>
                          <div className="text-ash">{addr.city}, {addr.state} - {addr.zip}</div>
                          <div className="text-ash">Phone: {addr.phone}</div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deleteAddress(addr.id);
                            loadData();
                          }}
                          className="text-ash hover:text-ember p-1.5 cursor-pointer"
                        >
                          <TrashBin className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {user && (
                  <form onSubmit={handleAddAddress} className="lg:col-span-5 rounded-2xl border border-smoke bg-graphite/70 p-6 space-y-3">
                    <h3 className="font-display text-lg font-bold text-bone">Add New Address</h3>
                    <Input required placeholder="Label (Home / Office)" value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} />
                    <Input required placeholder="Full Name" value={newAddr.name} onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })} />
                    <Input required placeholder="Phone" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} />
                    <Input required placeholder="Street Address" value={newAddr.street} onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })} />
                    <div className="grid grid-cols-2 gap-2">
                      <Input required placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} />
                      <Input required placeholder="State" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} />
                    </div>
                    <Input required placeholder="PIN Code" value={newAddr.zip} onChange={(e) => setNewAddr({ ...newAddr, zip: e.target.value })} />
                    <Button type="submit" className="w-full" disabled={addrSaving}>
                      <Plus className="h-4 w-4" />
                      {addrSaving ? 'Saving...' : 'Save Address'}
                    </Button>
                  </form>
                )}
              </div>
            )}

            {activeTab === 'designs' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold text-bone">Saved Custom Designs</h2>
                  <a href="/customize/clothing-mockup">
                    <Button size="sm">Open 3D Studio <ArrowRight className="h-3.5 w-3.5" /></Button>
                  </a>
                </div>
                {designs.length === 0 ? (
                  <div className="rounded-2xl border border-smoke bg-graphite/50 p-8 text-center font-mono text-xs text-ash">
                    No saved 3D customizer designs yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {designs.map((d) => (
                      <div key={d.id} className="rounded-2xl border border-smoke bg-graphite/70 p-4 space-y-3">
                        {d.previewUrl && (
                          <img src={d.previewUrl} alt={d.title} className="w-full aspect-square object-cover rounded-xl bg-charcoal" />
                        )}
                        <div className="font-display font-bold text-bone">{d.title}</div>
                        <div className="font-mono text-xs text-ash uppercase">{d.garmentType}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'bulk-orders' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold text-bone">Bulk Order Inquiries</h2>
                  <a href="/bulk-orders">
                    <Button size="sm">New Bulk Request</Button>
                  </a>
                </div>
                {bulkRequests.length === 0 ? (
                  <div className="rounded-2xl border border-smoke bg-graphite/50 p-8 text-center font-mono text-xs text-ash">
                    No bulk requests submitted yet.
                  </div>
                ) : (
                  bulkRequests.map((req) => (
                    <div key={req.id} className="rounded-2xl border border-smoke bg-graphite/70 p-5 flex justify-between items-center">
                      <div>
                        <div className="font-mono text-sm font-bold text-bone">{req.requestCode}</div>
                        <div className="font-mono text-xs text-ash">
                          {req.organization || req.eventType} · Est: {formatMoney(req.estimatedTotal)}
                        </div>
                      </div>
                      <Badge>{req.status}</Badge>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
