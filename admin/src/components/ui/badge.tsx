import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[#3B5EFF]/15 text-[#3B5EFF] border border-[#3B5EFF]/30',
        secondary: 'bg-white/5 text-[#8C8C96] border border-white/10',
        destructive: 'bg-red-500/15 text-red-400 border border-red-500/20',
        success: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20',
        warning: 'bg-amber-500/15 text-amber-400 border border-amber-500/20',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

type LegacyVariant =
  | 'processing'
  | 'placed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
  | 'low-stock'
  | 'out-of-stock'
  | 'active'
  | 'draft'
  | 'paid'
  | 'pending'
  | 'admin'
  | 'staff'
  | 'customer';

const VARIANTS: Record<LegacyVariant, string> = {
  processing: 'bg-amber-500/15 text-amber-400',
  placed: 'bg-blue-500/15 text-blue-400',
  shipped: 'bg-indigo-500/15 text-indigo-400',
  delivered: 'bg-green-500/15 text-green-400',
  cancelled: 'bg-red-500/15 text-red-400',
  refunded: 'bg-white/5 text-[#8C8C96]',
  'low-stock': 'bg-orange-500/15 text-orange-400',
  'out-of-stock': 'bg-red-500/15 text-red-400',
  active: 'bg-green-500/15 text-green-400',
  draft: 'bg-white/5 text-[#8C8C96]',
  paid: 'bg-green-500/15 text-green-400',
  pending: 'bg-amber-500/15 text-amber-400',
  admin: 'bg-[#3B5EFF]/10 text-[#3B5EFF]',
  staff: 'bg-amber-500/15 text-amber-400',
  customer: 'bg-white/5 text-[#8C8C96]',
};

export function AdminBadge({ variant, label }: { variant: LegacyVariant; label?: string }) {
  const displayLabel = label || variant.replace('-', ' ');
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide ${
        VARIANTS[variant] || VARIANTS.draft
      }`}
    >
      {displayLabel}
    </span>
  );
}
