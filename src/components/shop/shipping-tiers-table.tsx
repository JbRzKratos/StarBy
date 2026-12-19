'use client';

import React from 'react';
import { usePrice } from '@/lib/hooks/usePrice';

interface TierData {
  region: string;
  standard: string;
  express: string;
  freeThreshold: number;
}

const TIERS: TierData[] = [
  {
    region: 'Domestic (India)',
    standard: '3-5 days (₹70 under ₹1,000)',
    express: '1-2 days',
    freeThreshold: 1000,
  },
  {
    region: 'Asia Pacific',
    standard: '7-10 days',
    express: '3-5 days',
    freeThreshold: 2499,
  },
  {
    region: 'Europe & Americas',
    standard: '10-14 days',
    express: '5-7 days',
    freeThreshold: 3999,
  },
  {
    region: 'Rest of World',
    standard: '12-18 days',
    express: '7-10 days',
    freeThreshold: 4999,
  },
];

export function ShippingTiersTable() {
  const { formatPrice } = usePrice();

  return (
    <div className="mb-12">
      {/* Mobile stacked tier cards */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {TIERS.map((tier) => (
          <div
            key={tier.region}
            className="bg-graphite border border-smoke rounded-lg p-4 space-y-2.5"
          >
            <div className="font-display text-body-md font-bold text-bone">{tier.region}</div>
            <div className="grid grid-cols-3 gap-2 font-mono text-xs pt-1 border-t border-smoke/40">
              <div>
                <span className="text-ash uppercase block text-[10px]">Standard</span>
                <span className="text-pearl">{tier.standard}</span>
              </div>
              <div>
                <span className="text-ash uppercase block text-[10px]">Express</span>
                <span className="text-pearl">{tier.express}</span>
              </div>
              <div>
                <span className="text-ash uppercase block text-[10px]">Free Above</span>
                <span className="text-cobalt font-bold">{formatPrice(tier.freeThreshold)}+</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b border-smoke">
              <th className="text-left py-4 font-mono text-caption text-ash uppercase tracking-widest">
                Region
              </th>
              <th className="text-left py-4 font-mono text-caption text-ash uppercase tracking-widest">
                Standard
              </th>
              <th className="text-left py-4 font-mono text-caption text-ash uppercase tracking-widest">
                Express
              </th>
              <th className="text-left py-4 font-mono text-caption text-ash uppercase tracking-widest">
                Free Above
              </th>
            </tr>
          </thead>
          <tbody>
            {TIERS.map((tier) => (
              <tr key={tier.region} className="border-b border-smoke/50">
                <td className="py-4 font-display text-body-md text-bone">{tier.region}</td>
                <td className="py-4 font-mono text-body-sm text-pearl">{tier.standard}</td>
                <td className="py-4 font-mono text-body-sm text-pearl">{tier.express}</td>
                <td className="py-4 font-mono text-body-sm text-cobalt">
                  {formatPrice(tier.freeThreshold)}+
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
