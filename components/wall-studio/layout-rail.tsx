'use client';

import { useEffect, useRef } from 'react';
import { LayoutGrid, LockKeyhole } from 'lucide-react';
import { useWallStudioStore } from '@/lib/wall-studio/store';
import { STUDIO_LAYOUTS } from '@/lib/wall-studio/studio-layouts';
import { LayoutPreview } from './layout-preview';

export function LayoutRail() {
  const { currentLayout, setLayout, openLayoutSelector, layoutPrices, isPickerOpen } =
    useWallStudioStore();
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    selectedRef.current?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'smooth',
    });
  }, [currentLayout.id]);
  return (
    <section
      aria-label="Fixed wall layouts"
      className={`${isPickerOpen ? 'hidden md:block' : 'block'} shrink-0 border-b border-white/10 bg-[#101115] px-3 py-2 sm:px-6 sm:py-3`}
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <h1 className="text-xs font-semibold sm:text-sm">
          <span>Your wall, your collection</span>
          <span className="ml-2 hidden text-xs font-normal text-white/45 sm:inline">
            Choose a layout. Make every poster yours.
          </span>
        </h1>
        <button
          type="button"
          onClick={openLayoutSelector}
          className="flex shrink-0 items-center gap-1.5 text-[11px] text-white/65 hover:text-white"
        >
          <LayoutGrid size={13} />
          All layouts
        </button>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
        {STUDIO_LAYOUTS.map((layout) => {
          const selected = layout.id === currentLayout.id;
          return (
            <button
              key={layout.id}
              type="button"
              ref={selected ? selectedRef : undefined}
              aria-pressed={selected}
              onClick={() => setLayout(layout.id)}
              className={`flex w-[152px] shrink-0 items-center gap-2 rounded-xl border p-2 text-left transition-colors sm:w-[196px] ${selected ? 'border-[#7890ff] bg-[#3B5EFF]/15' : 'border-white/10 bg-white/[0.02] hover:border-white/35'}`}
            >
              <span className="block h-10 w-14 shrink-0 rounded bg-black/25 p-1">
                <LayoutPreview layout={layout} />
              </span>
              <span className="min-w-0">
                <span
                  className="block truncate text-[10px] font-medium sm:text-xs"
                  title={layout.name}
                >
                  {layout.name}
                </span>
                <span className="mt-1 block text-[10px] text-white/50">
                  {layout.physicalPrintCount} prints · ₹
                  {(
                    layoutPrices[layout.slug] ??
                    layoutPrices[layout.id] ??
                    layout.basePrice
                  ).toLocaleString('en-IN')}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-1 hidden items-center gap-1.5 text-[10px] text-white/40 sm:flex">
        <LockKeyhole size={11} />
        Placement is fixed. Tap any poster to change its design.
      </p>
    </section>
  );
}
