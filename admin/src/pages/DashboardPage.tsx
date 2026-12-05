import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Persons,
  ChartColumn,
  TriangleExclamation,
  CircleDollar,
} from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AdminBadge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/StatusBadge';
import { RevenueChart, type RevenuePoint } from '@/components/RevenueChart';
import { StorageWidget } from '@/components/StorageWidget';

interface DashboardPayload {
  stats: {
    totalRevenue: number;
    ordersToday: number;
    totalCustomers: number;
    totalOrders: number;
    aov: number;
  };
  recentOrders: Array<{
    id: string;
    publicOrderId?: string;
    customerName: string;
    customerEmail: string;
    total: number;
    status: string;
    paymentStatus: string;
    paymentProvider: string;
    createdAt: string;
    itemCount: number;
  }>;
  revenueData90d: RevenuePoint[];
  topProducts: Array<{ id: string; name: string; unitsSold: number }>;
  lowStockVariants: Array<{
    id: string;
    name: string;
    color: string;
    stockQuantity: number;
    inStock: boolean;
    product: { id: string; name: string };
  }>;
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await adminApi.getDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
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

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-56 bg-white/5 rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-white/5 border border-white/10" />
          ))}
        </div>
        <div className="h-72 rounded-xl bg-white/5 border border-white/10" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-red-500/30 bg-red-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-400 text-base">
            <TriangleExclamation className="w-5 h-5 shrink-0" />
            Unable to Load Dashboard
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-300 font-mono">{error || 'No dashboard data returned.'}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void load();
            }}
            className="px-4 py-2 rounded-lg bg-amber-500 text-black text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </CardContent>
      </Card>
    );
  }

  const { stats, recentOrders, revenueData90d, topProducts, lowStockVariants } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Overview Dashboard</h1>
          <p className="text-sm text-slate-400 font-mono mt-1">
            Real-time orders, revenue & inventory across Fregoro Studios
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-mono uppercase tracking-wider text-[#8C8C96]">
              Total Revenue
            </CardTitle>
            <CircleDollar className="w-4 h-4 text-[#3B5EFF]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-white">{formatINR(stats.totalRevenue)}</div>
            <p className="text-xs font-mono text-[#8C8C96] mt-1">Paid & completed orders</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-mono uppercase tracking-wider text-[#8C8C96]">
              Orders Today
            </CardTitle>
            <ShoppingBag className="w-4 h-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-white">{stats.ordersToday}</div>
            <p className="text-xs font-mono text-[#8C8C96] mt-1">{stats.totalOrders} lifetime orders</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-mono uppercase tracking-wider text-[#8C8C96]">
              Registered Customers
            </CardTitle>
            <Persons className="w-4 h-4 text-[#ED9518]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-white">{stats.totalCustomers}</div>
            <p className="text-xs font-mono text-[#8C8C96] mt-1">Customer accounts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-mono uppercase tracking-wider text-[#8C8C96]">
              Average Order Value
            </CardTitle>
            <ChartColumn className="w-4 h-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-white">{formatINR(stats.aov)}</div>
            <p className="text-xs font-mono text-[#8C8C96] mt-1">Per paid checkout</p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RevenueChart orders={revenueData90d} />
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Top Selling Products (30d)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topProducts.length === 0 ? (
              <p className="text-xs font-mono text-[#8C8C96] py-8 text-center">No paid units sold yet.</p>
            ) : (
              topProducts.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-black/25 border border-white/5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono text-[#8C8C96] w-5">#{idx + 1}</span>
                    <span className="text-sm font-medium text-white truncate">{p.name}</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#3B5EFF] shrink-0">
                    {p.unitsSold} sold
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 overflow-hidden">
          <CardHeader className="pb-3 flex-row items-center justify-between space-y-0">
            <CardTitle>Recent Orders</CardTitle>
            <Link to="/orders" className="text-xs font-mono text-[#3B5EFF] hover:underline">
              View all →
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#121215] border-y border-white/10 text-slate-300">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {recentOrders.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => navigate(`/orders/${o.id}`)}
                      className="hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-semibold text-white">
                        {o.publicOrderId || `#${o.id}`}
                      </td>
                      <td className="px-4 py-3 text-slate-300 truncate max-w-[160px]">
                        {o.customerName}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-4 py-3">
                        <AdminBadge
                          variant={o.paymentStatus === 'paid' ? 'paid' : 'pending'}
                          label={o.paymentStatus}
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-white">
                        {formatINR(o.total)}
                      </td>
                    </tr>
                  ))}
                  {recentOrders.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-[#8C8C96]">
                        No orders placed yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3 flex-row items-center gap-2 space-y-0">
            <TriangleExclamation className="w-4 h-4 text-amber-400" />
            <CardTitle>Low Stock Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 max-h-80 overflow-y-auto">
            {lowStockVariants.length === 0 ? (
              <p className="text-xs font-mono text-emerald-400 py-6 text-center">
                All product variants are sufficiently stocked.
              </p>
            ) : (
              lowStockVariants.map((v) => (
                <Link
                  key={v.id}
                  to={`/products/${v.product.id}/edit`}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-black/25 border border-white/5 hover:border-white/20 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{v.product.name}</p>
                    <p className="text-[11px] font-mono text-[#8C8C96]">
                      {v.name} · {v.color}
                    </p>
                  </div>
                  <AdminBadge
                    variant={!v.inStock || v.stockQuantity === 0 ? 'out-of-stock' : 'low-stock'}
                    label={!v.inStock || v.stockQuantity === 0 ? 'OUT' : `${v.stockQuantity} LEFT`}
                  />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Infrastructure Storage */}
      <StorageWidget />
    </div>
  );
}
