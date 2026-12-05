import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog';
import { useState, useTransition } from 'react';
import { Button } from './button';

export function ConfirmDialog({
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  destructive = false,
}: {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => Promise<void> | void;
  onCancel: () => void;
  destructive?: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <AlertDialogPrimitive.Root open onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <AlertDialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/10 bg-[#1A1A1E] p-6 shadow-2xl">
          <AlertDialogPrimitive.Title className="text-base font-semibold text-[#F5F1EA] mb-2">
            {title}
          </AlertDialogPrimitive.Title>
          <AlertDialogPrimitive.Description className="text-sm text-[#8C8C96] mb-6">
            {description}
          </AlertDialogPrimitive.Description>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onCancel} disabled={isPending}>
              {cancelLabel}
            </Button>
            <Button
              variant={destructive ? 'destructive' : 'default'}
              disabled={isPending}
              onClick={() => startTransition(async () => { await onConfirm(); })}
            >
              {isPending ? 'Working...' : confirmLabel}
            </Button>
          </div>
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}

export { useState };
