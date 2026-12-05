import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-cobalt/40 bg-cobalt/15 text-cobalt',
        secondary: 'border-smoke bg-graphite text-pearl',
        ember: 'border-ember/40 bg-ember/15 text-ember',
        outline: 'border-smoke text-ash',
        success: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
