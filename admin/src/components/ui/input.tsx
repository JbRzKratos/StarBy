import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-lg border border-white/15 bg-black/25 px-3 py-1.5 text-sm text-[#F5F1EA] placeholder:text-[#8C8C96] focus-visible:outline-none focus-visible:border-[#3B5EFF] focus-visible:ring-1 focus-visible:ring-[#3B5EFF] disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[80px] w-full rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-[#F5F1EA] placeholder:text-[#8C8C96] focus-visible:outline-none focus-visible:border-[#3B5EFF] focus-visible:ring-1 focus-visible:ring-[#3B5EFF] disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
