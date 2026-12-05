import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { adminApi } from '@/lib/api';
import { formatINR } from '@/lib/utils';

export function AnalyticsPage() {
  const [data, setData] = useState<{
    totalRevenue30d: number;
    totalOrders30d: number;
    avgOrderValue: number;
    chartData: Array<{ date: string; revenue: number }>;
    topSellers: Array<{ name: string; unitsSold: number }>;
  } | null>(null);

  useEffect(() => {
    adminApi
      .getAnalytics()
      .then((res) => setData(res))
      .catch(() => {});
  }, []);

  if (!data) {
    return <div className="p-8 font-mono text-sm text-[#8C8C96]">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">Analytics</h1>
        <p className="text-sm font-mono text-[#8C8C96] mt-1">30-Day sales velocity & product mix</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5">
          <p className="text-xs uppercase tracking-widest text-[#8C8C96] mb-2">30-Day Revenue</p>
          <p className="text-2xl font-bold text-white">{formatINR(data.totalRevenue30d)}</p>
        </div>
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5">
          <p className="text-xs uppercase tracking-widest text-[#8C8C96] mb-2">Total Paid Orders</p>
          <p className="text-2xl font-bold text-white">{data.totalOrders30d}</p>
        </div>
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5">
          <p className="text-xs uppercase tracking-widest text-[#8C8C96] mb-2">Average Order Value</p>
          <p className="text-2xl font-bold text-white">{formatINR(data.avgOrderValue)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#1A1A1E] border border-white/10 rounded-xl p-5">
          <h2 className="font-mono text-xs uppercase tracking-widest text-slate-300 mb-6">
            Revenue Trend (30 Days)
          </h2>
          <div className="h-72 w-full font-mono">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.chartData} margin={{ top: 0, right: 0, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B5EFF" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3B5EFF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#8C8C96' }} dy={8} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#8C8C96' }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: '#16161A', color: '#F5F1EA' }}
                  formatter={(value: any) => [formatINR(Number(value || 0)), 'Revenue']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#3B5EFF" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5">
          <h2 className="font-mono text-xs uppercase tracking-widest text-slate-300 mb-6">
            Top Selling Products
          </h2>
          <div className="h-72 w-full font-mono">
            {data.topSellers.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topSellers} layout="vertical" margin={{ top: 0, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.08)" />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#8C8C96' }} />
                  <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#F5F1EA' }} width={115} />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: '#16161A', color: '#F5F1EA' }}
                    formatter={(value: any) => [value, 'Units Sold']}
                  />
                  <Bar dataKey="unitsSold" fill="#3B5EFF" radius={[0, 4, 4, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm text-[#8C8C96]">
                No sales data yet
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
