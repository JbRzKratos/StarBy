import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

export interface RevenuePoint {
  date: string;
  total: number;
}

export function RevenueChart({ orders }: { orders: RevenuePoint[] }) {
  const [range, setRange] = useState<'30d' | '90d'>('30d');

  const chartData = useMemo(() => {
    const days = range === '30d' ? 30 : 90;
    const now = new Date();
    const dailyMap = new Map<string, number>();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      dailyMap.set(label, 0);
    }

    for (const o of orders) {
      const d = new Date(o.date);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      if (dailyMap.has(label)) {
        dailyMap.set(label, (dailyMap.get(label) || 0) + (o.total || 0));
      }
    }

    return Array.from(dailyMap.entries()).map(([date, revenue]) => ({ date, revenue }));
  }, [orders, range]);

  return (
    <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 shadow-lg">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-base font-semibold text-white">Revenue Trend</h3>
          <p className="text-xs font-mono text-[#8C8C96] mt-0.5">Paid & completed order volume</p>
        </div>
        <div className="flex items-center gap-1 bg-black/30 border border-white/10 rounded-lg p-1">
          {(['30d', '90d'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                range === r ? 'bg-[#3B5EFF] text-white font-semibold' : 'text-[#8C8C96] hover:text-white'
              }`}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="h-64 w-full font-mono">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
            <defs>
              <linearGradient id="adminRevGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B5EFF" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#3B5EFF" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: '#8C8C96' }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: '#8C8C96' }}
              tickFormatter={(v) => `₹${v}`}
            />
            <Tooltip
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.12)',
                backgroundColor: '#16161A',
                color: '#F5F1EA',
              }}
              formatter={(v: any) => [`₹${Number(v || 0).toLocaleString('en-IN')}`, 'Revenue']}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#3B5EFF"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#adminRevGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
