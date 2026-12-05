'use client';

import { Trash2 } from 'lucide-react';

export function RemoveEditionButton({ disabled = false }: { disabled?: boolean }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      onClick={(event) => {
        if (
          !window.confirm(
            'Remove this product from Limited Edition? It will return to the normal catalogue. This cannot be undone.',
          )
        ) {
          event.preventDefault();
        }
      }}
      className="inline-flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 transition-colors hover:border-rose-400/60 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Trash2 size={14} />
      Remove drop
    </button>
  );
}
