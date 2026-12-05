'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { STUDIO_LAYOUTS } from '@/lib/wall-studio/studio-layouts';
import { useWallStudioStore } from '@/lib/wall-studio/store';
import { LayoutPreview } from './layout-preview';

export function LayoutSelectorModal() {
  const { isLayoutSelectorOpen, currentLayout, closeLayoutSelector, setLayout, layoutPrices } =
    useWallStudioStore();
  const [filter, setFilter] = useState<'all' | 'hybrid' | 'gallery'>('all');
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isLayoutSelectorOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLayoutSelector();
      if (event.key === 'Tab') {
        const nodes =
          dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
        if (!nodes?.length) return;
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (
          event.shiftKey &&
          (document.activeElement === first || document.activeElement === dialogRef.current)
        ) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      previous?.focus();
    };
  }, [isLayoutSelectorOpen, closeLayoutSelector]);
  if (!isLayoutSelectorOpen) return null;
  const layouts = STUDIO_LAYOUTS.filter((layout) => filter === 'all' || layout.category === filter);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeLayoutSelector();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wall-layout-title"
        className="flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#101115] shadow-2xl outline-none"
      >
        <div className="shrink-0 border-b border-white/10 p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-[#a7b7ff]">
                {STUDIO_LAYOUTS.length} fixed arrangements
              </p>
              <h2 id="wall-layout-title" className="mt-1 text-xl font-semibold text-white">
                Choose your wall layout
              </h2>
              <p className="mt-1 text-xs text-white/45">
                Every position is planned. You choose the posters.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close layout selector"
              onClick={closeLayoutSelector}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/5 text-white/70 hover:bg-white/10"
            >
              <X size={18} />
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                { key: 'all', label: 'All layouts' },
                { key: 'hybrid', label: 'Split + posters' },
                { key: 'gallery', label: 'Gallery walls' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={`rounded-full px-3 py-2 text-xs ${filter === tab.key ? 'bg-[#3B5EFF] text-white' : 'bg-white/5 text-white/60 hover:text-white'}`}
              >
                {tab.label} ·{' '}
                {
                  STUDIO_LAYOUTS.filter(
                    (layout) => tab.key === 'all' || layout.category === tab.key,
                  ).length
                }
              </button>
            ))}
          </div>
        </div>
        <div className="min-h-0 overflow-y-auto p-3 sm:p-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {layouts.map((layout) => {
              const selected = currentLayout.id === layout.id;
              const price =
                layoutPrices[layout.slug] ?? layoutPrices[layout.id] ?? layout.basePrice;
              return (
                <button
                  key={layout.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setLayout(layout.id)}
                  className={`relative overflow-hidden rounded-xl border text-left transition-colors ${selected ? 'border-[#7890ff] bg-[#3B5EFF]/10' : 'border-white/10 bg-white/[0.02] hover:border-white/35'}`}
                >
                  <div className="h-24 bg-black/20 p-3 sm:h-32">
                    <LayoutPreview layout={layout} />
                  </div>
                  {selected && (
                    <span className="absolute right-2 top-2 rounded-full bg-[#3B5EFF] p-1 text-white">
                      <Check size={12} />
                    </span>
                  )}
                  <div className="border-t border-white/5 p-3">
                    <h3 className="text-xs font-semibold text-white">{layout.name}</h3>
                    <p className="mt-1 text-[10px] text-white/45">
                      {layout.physicalPrintCount} prints · {layout.coverageLabel}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-white">
                      ₹{price.toLocaleString('en-IN')}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
