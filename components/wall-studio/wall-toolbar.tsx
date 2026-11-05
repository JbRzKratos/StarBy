'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LayoutGrid,
  Sparkles,
  Undo2,
  Redo2,
  Share2,
  ShoppingBag,
  MoreHorizontal,
  X,
  Ruler,
  Shuffle,
  RotateCcw,
} from 'lucide-react';
import { useWallStudioStore } from '@/lib/wall-studio/store';
import { useCartStore } from '@/lib/stores/cart-store';
import { FREGORO_THEMES } from '@/lib/wall-studio/themes-data';
import { FregoroLogo } from '@/components/ui/fregoro-logo';

export function WallToolbar() {
  const {
    openLayoutSelector,
    openPlacementsModal,
    undo,
    redo,
    historyIndex,
    history,
    openShareModal,
    viewMode,
    setViewMode,
    shuffle,
    resetWall,
    themeFill,
    cleanWallColor,
    setCleanWallColor,
  } = useWallStudioStore();
  const cartCount = useCartStore((state) =>
    state.items.reduce((sum, item) => sum + item.quantity, 0),
  );
  const toggleCart = useCartStore((state) => state.toggleCart);
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!toolsOpen) return;
    const close = (event: PointerEvent) => {
      if (!toolsRef.current?.contains(event.target as Node)) setToolsOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setToolsOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [toolsOpen]);
  const toolClass =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/65 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-25';
  return (
    <header className="relative z-30 flex h-14 w-full shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0A0B0E] px-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-2 sm:gap-4">
        <FregoroLogo variant="mark" size="sm" href="/" />
        <span className="hidden border-l border-white/15 pl-4 text-sm font-semibold lg:inline">
          Wall Studio
        </span>
        <button
          type="button"
          onClick={openLayoutSelector}
          className="flex h-10 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs text-white/80 hover:bg-white/10"
        >
          <LayoutGrid size={14} />
          Layouts
        </button>
        <button
          type="button"
          onClick={openPlacementsModal}
          className="flex h-10 items-center gap-1.5 rounded-full bg-[#3B5EFF]/15 px-3 text-xs text-[#a7b7ff] hover:bg-[#3B5EFF]/25"
        >
          <Sparkles size={14} />
          <span className="hidden min-[400px]:inline">Wall ideas</span>
        </button>
      </div>
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        <button
          type="button"
          onClick={undo}
          disabled={historyIndex <= 0}
          aria-label="Undo poster change"
          className={`${toolClass} hidden sm:flex`}
        >
          <Undo2 size={16} />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={historyIndex >= history.length - 1}
          aria-label="Redo poster change"
          className={`${toolClass} hidden sm:flex`}
        >
          <Redo2 size={16} />
        </button>
        <button
          type="button"
          onClick={openShareModal}
          aria-label="Share wall"
          className={`${toolClass} hidden sm:flex`}
        >
          <Share2 size={16} />
        </button>
        <div ref={toolsRef} className="relative">
          <button
            type="button"
            onClick={() => setToolsOpen(!toolsOpen)}
            aria-label="More studio tools"
            aria-expanded={toolsOpen}
            className={toolClass}
          >
            {toolsOpen ? <X size={18} /> : <MoreHorizontal size={18} />}
          </button>
          {toolsOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-white/15 bg-[#15171c] p-3 shadow-2xl">
              <div className="mb-2 flex gap-1 sm:hidden">
                <button
                  type="button"
                  onClick={undo}
                  disabled={historyIndex <= 0}
                  className={`${toolClass} flex-1`}
                  aria-label="Undo"
                >
                  <Undo2 size={16} />
                </button>
                <button
                  type="button"
                  onClick={redo}
                  disabled={historyIndex >= history.length - 1}
                  className={`${toolClass} flex-1`}
                  aria-label="Redo"
                >
                  <Redo2 size={16} />
                </button>
                <button
                  type="button"
                  onClick={openShareModal}
                  className={`${toolClass} flex-1`}
                  aria-label="Share"
                >
                  <Share2 size={16} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setViewMode(viewMode === 'print-map' ? 'clean' : 'print-map');
                  setToolsOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg p-2 text-xs text-white/75 hover:bg-white/5"
              >
                <Ruler size={14} />
                {viewMode === 'print-map' ? 'Show room preview' : 'Show numbered print map'}
              </button>
              <button
                type="button"
                onClick={() => {
                  shuffle('all');
                  setToolsOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg p-2 text-xs text-white/75 hover:bg-white/5"
              >
                <Shuffle size={14} />
                Shuffle unlocked posters
              </button>
              <label className="mt-2 block text-[10px] text-white/45">
                Fill with a theme
                <select
                  defaultValue=""
                  onChange={(event) => {
                    if (event.target.value) {
                      themeFill(event.target.value);
                      setToolsOpen(false);
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#22252a] p-2 text-xs text-white"
                >
                  <option value="" disabled>
                    Choose a theme
                  </option>
                  {FREGORO_THEMES.map((theme) => (
                    <option key={theme.slug} value={theme.slug}>
                      {theme.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="my-3 flex items-center justify-between">
                <span className="text-[10px] text-white/45">Focus wall shade</span>
                <input
                  type="color"
                  value={cleanWallColor}
                  onChange={(event) => setCleanWallColor(event.target.value)}
                  aria-label="Focus wall shade"
                  className="h-7 w-7 cursor-pointer rounded"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  resetWall();
                  setToolsOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg p-2 text-xs text-red-300 hover:bg-red-500/10"
              >
                <RotateCcw size={14} />
                Clear wall
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={toggleCart}
          aria-label={`Open cart${cartCount ? `, ${cartCount} items` : ''}`}
          className={`${toolClass} relative bg-white/5`}
        >
          <ShoppingBag size={17} />
          {cartCount > 0 && (
            <span className="absolute right-0 top-0 rounded-full bg-[#3B5EFF] px-1.5 text-[9px] text-white">
              {cartCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
