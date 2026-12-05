import { useState } from 'react';
import { Xmark, CircleCheck, TriangleExclamation } from '@gravity-ui/icons';

export function AdminToast({
  message,
  type,
  onDismiss,
}: {
  message: string;
  type: 'success' | 'error';
  onDismiss: () => void;
}) {
  return (
    <div
      className={`fixed bottom-4 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-medium transition-all ${
        type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
      }`}
    >
      {type === 'success' ? <CircleCheck className="w-4 h-4" /> : <TriangleExclamation className="w-4 h-4" />}
      <span>{message}</span>
      <button onClick={onDismiss} className="text-white/80 hover:text-white ml-1 cursor-pointer">
        <Xmark className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  function show(message: string, type: 'success' | 'error' = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  return { toast, show, dismiss: () => setToast(null) };
}
