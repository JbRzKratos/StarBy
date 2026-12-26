'use client';

import { lazy, Suspense, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from '@/lib/gsap-config';
import { SplitPosterPanel } from '../split-poster-panel';
import { usePrice } from '@/lib/hooks/usePrice';

const ArRoomPreview = lazy(() =>
  import('../ar-room-preview').then((m) => ({ default: m.ArRoomPreview })),
);
import { ErrorBoundary } from '@/components/error-boundary';
import {
  CLASSIC_PANELS,
  GRID_OPTIONS,
  LAYOUT_STYLES,
  SAMPLE_GRADIENT,
  SPLIT_FAMILY_FILTERS,
  STEPPED_PANELS,
  useSplitPosterVisualizerState,
} from './split-poster-visualizer.shared';

export function SplitPosterVisualizerMobile() {
  const state = useSplitPosterVisualizerState(true);
  const [arOpen, setArOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { formatPrice } = usePrice();

  useGSAP(
    () => {
      if (!panelsRef.current) return;
      const panels = Array.from(panelsRef.current.children);
      const tl = gsap.timeline({ paused: true });

      panels.forEach((panel, i) => {
        const data = state.panelsData[i];
        if (!data) return;

        if (state.layoutStyle === 'grid') {
          const c = data.gridCol ?? 0;
          const r = data.gridRow ?? 0;
          const ox = (c - (state.gridConfig.cols - 1) / 2) * 12;
          const oy = (r - (state.gridConfig.rows - 1) / 2) * 12;
          tl.to(panel, { x: ox, y: oy, duration: 0.45, ease: 'power2.out' }, 0);
        } else if (state.layoutStyle === 'stepped' || state.orientation === 'vertical') {
          const pCount =
            state.layoutStyle === 'stepped' ? (state.panelCount === 5 ? 5 : 3) : state.panelCount;
          const ox = (i - (pCount - 1) / 2) * 10;
          tl.to(panel, { x: ox, y: -4, duration: 0.45, ease: 'power2.out' }, 0);
        } else {
          const oy = (i - (state.panelCount - 1) / 2) * 10;
          tl.to(panel, { y: oy, x: -4, duration: 0.45, ease: 'power2.out' }, 0);
        }
      });

      let isExpanded = false;
      const toggle = () => {
        if (isExpanded) tl.reverse();
        else tl.play();
        isExpanded = !isExpanded;
      };
      const container = panelsRef.current;
      container.addEventListener('click', toggle);
      return () => container.removeEventListener('click', toggle);
    },
    {
      scope: panelsRef,
      dependencies: [
        state.layoutStyle,
        state.orientation,
        state.panelCount,
        state.gridConfig,
        state.panelsData,
      ],
    },
  );

  return (
    <div ref={containerRef} className="space-y-6">
      {/* Selected Artwork Header */}
      <div className="border border-smoke/60 bg-graphite/60 rounded-xl p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="font-mono text-[9px] text-cobalt uppercase tracking-wider font-bold block">
            {state.uploadedImage
              ? 'Custom Upload'
              : state.selectedArtwork?.familyLabel || 'Split Wall Art'}
          </span>
          <h2 className="font-display text-lg font-bold text-bone truncate">
            {state.uploadedImage
              ? 'Your Custom Split Poster'
              : state.selectedArtwork?.name || 'Split Poster'}
          </h2>
          <p className="font-mono text-[10px] text-ash truncate">
            {state.activeSplitTypeOption?.shortLabel} ·{' '}
            {state.finish === 'gloss' ? 'Gloss Finish' : 'Matte Finish'}
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="font-mono text-xl font-bold text-bone block">
            {formatPrice(state.currentPrice)}
          </span>
        </div>
      </div>

      {/* Type & Finish Controls */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
          <span className="font-mono text-[11px] text-ash uppercase tracking-wider shrink-0">
            Type:
          </span>
          <div className="flex border border-smoke rounded-md overflow-hidden shrink-0">
            {LAYOUT_STYLES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  state.setLayoutStyle(s);
                  if (s === 'stepped' && ![3, 5].includes(state.panelCount)) {
                    state.setPanelCount(3);
                  }
                }}
                className={`px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors border-l first:border-l-0 border-smoke ${
                  state.layoutStyle === s
                    ? 'bg-cobalt text-bone font-bold'
                    : 'bg-graphite text-ash'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {state.layoutStyle === 'classic' && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex border border-smoke rounded-md overflow-hidden">
              <button
                type="button"
                onClick={() => state.setOrientation('vertical')}
                className={`px-2.5 py-1.5 font-mono text-[10px] uppercase border-r border-smoke ${
                  state.orientation === 'vertical' ? 'bg-cobalt text-bone font-bold' : 'bg-graphite text-ash'
                }`}
              >
                Side-by-Side
              </button>
              <button
                type="button"
                onClick={() => state.setOrientation('horizontal')}
                className={`px-2.5 py-1.5 font-mono text-[10px] uppercase ${
                  state.orientation === 'horizontal' ? 'bg-cobalt text-bone font-bold' : 'bg-graphite text-ash'
                }`}
              >
                Top-to-Bottom
              </button>
            </div>
            <div className="flex gap-1.5">
              {CLASSIC_PANELS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => state.setPanelCount(n)}
                  className={`w-8 h-8 border font-mono text-xs rounded-md ${
                    state.panelCount === n
                      ? 'border-cobalt text-cobalt bg-cobalt/10 font-bold'
                      : 'border-smoke text-ash'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}

        {state.layoutStyle === 'stepped' && (
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-ash uppercase">Panels:</span>
            <div className="flex gap-2">
              {STEPPED_PANELS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => state.setPanelCount(n)}
                  className={`w-8 h-8 border font-mono text-xs rounded-md ${
                    (state.panelCount === 5 ? 5 : 3) === n
                      ? 'border-cobalt text-cobalt bg-cobalt/10 font-bold'
                      : 'border-smoke text-ash'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}

        {state.layoutStyle === 'grid' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] text-ash uppercase">Grid:</span>
            <div className="flex border border-smoke rounded-md overflow-hidden">
              {GRID_OPTIONS.map((opt) => {
                const isActive =
                  state.gridConfig.cols === opt.cols && state.gridConfig.rows === opt.rows;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => state.setGridConfig({ cols: opt.cols, rows: opt.rows })}
                    className={`px-3 py-1.5 font-mono text-[11px] uppercase border-l first:border-l-0 border-smoke ${
                      isActive ? 'bg-cobalt text-bone font-bold' : 'bg-graphite text-ash'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <div className="flex border border-smoke rounded-md overflow-hidden">
              <button
                type="button"
                onClick={() => state.setOrientation('vertical')}
                className={`px-2.5 py-1.5 font-mono text-[10px] uppercase border-r border-smoke ${
                  state.orientation === 'vertical' ? 'bg-cobalt text-bone font-bold' : 'bg-graphite text-ash'
                }`}
              >
                Portrait
              </button>
              <button
                type="button"
                onClick={() => state.setOrientation('horizontal')}
                className={`px-2.5 py-1.5 font-mono text-[10px] uppercase ${
                  state.orientation === 'horizontal' ? 'bg-cobalt text-bone font-bold' : 'bg-graphite text-ash'
                }`}
              >
                Landscape
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-ash uppercase shrink-0">Finish:</span>
          <div className="flex flex-1 border border-smoke rounded-md overflow-hidden">
            <button
              type="button"
              onClick={() => state.setFinish('matte')}
              className={`flex-1 py-2 font-mono text-[10px] uppercase border-r border-smoke ${
                state.finish === 'matte'
                  ? 'bg-cobalt text-bone font-bold'
                  : 'bg-graphite text-ash'
              }`}
            >
              Matte ({formatPrice(state.currentMattePrice)})
            </button>
            <button
              type="button"
              onClick={() => state.setFinish('gloss')}
              className={`flex-1 py-2 font-mono text-[10px] uppercase ${
                state.finish === 'gloss'
                  ? 'bg-cobalt text-bone font-bold'
                  : 'bg-graphite text-ash'
              }`}
            >
              Gloss (+₹{state.glossSurcharge})
            </button>
          </div>
        </div>
      </div>

      {/* Preview Canvas */}
      <div className="bg-graphite border border-smoke rounded-xl p-4 overflow-hidden flex flex-col items-center justify-center min-h-[320px] relative w-full">
        <div
          ref={panelsRef}
          className="cursor-pointer mx-auto relative z-10"
          style={{
            display: state.layoutStyle === 'grid' ? 'grid' : 'flex',
            gridTemplateColumns:
              state.layoutStyle === 'grid' ? `repeat(${state.gridConfig.cols}, 1fr)` : undefined,
            flexDirection:
              state.layoutStyle === 'classic' && state.orientation === 'horizontal' ? 'column' : 'row',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          {state.panelsData.map((data, i) => (
            <SplitPosterPanel
              key={i}
              width={data.width}
              height={data.height}
              bgPosition={data.bgPosition}
              bgSize={data.bgSize}
              gradient={SAMPLE_GRADIENT}
              imageSrc={state.activeImageSrc}
            />
          ))}
        </div>

        <div className="mt-6 font-mono text-[10px] text-ash">
          Tap panels to preview wall gap spacing
        </div>
      </div>

      {/* Exact Physical Size & Wall Coverage */}
      {state.activeSplitTypeOption && (
        <div className="border border-smoke/50 bg-[#121215] rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-cobalt font-bold">
              Overall Wall Size
            </span>
            <span className="font-mono text-xs font-bold text-bone">
              {state.activeSplitTypeOption.overallSizeIn} ({state.activeSplitTypeOption.overallSizeCm})
            </span>
          </div>
          <p className="font-mono text-[11px] text-pearl">
            {state.activeSplitTypeOption.panelSizeDetail}
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col gap-3">
        <input
          type="file"
          accept="image/png, image/jpeg, image/webp"
          className="hidden"
          ref={fileInputRef}
          onChange={state.handleFileUpload}
        />
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="border border-smoke bg-graphite text-pearl font-mono text-[11px] uppercase tracking-wider py-3.5 px-3 rounded-lg"
          >
            {state.uploadedImage ? 'Change Photo' : 'Upload Photo'}
          </button>
          <button
            type="button"
            onClick={() => setArOpen(true)}
            className="border border-smoke bg-graphite text-pearl font-mono text-[11px] uppercase tracking-wider py-3.5 px-3 rounded-lg flex items-center justify-center gap-1.5"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            <span>View in Room</span>
          </button>
        </div>

        <button
          type="button"
          onClick={state.handleOrderPrint}
          className="w-full py-4 bg-cobalt text-bone font-mono text-caption font-bold uppercase tracking-widest rounded-lg shadow-lg shadow-cobalt/20"
        >
          Add to Cart — {formatPrice(state.currentPrice)}
        </button>
      </div>

      {/* Curated Split Posters Browser */}
      <section className="pt-6 border-t border-smoke/50 space-y-4">
        <div className="space-y-3">
          <h3 className="font-display text-lg font-bold text-bone">
            All Split Artworks ({state.filteredArtworks.length})
          </h3>
          <input
            type="search"
            value={state.pickerSearch}
            onChange={(e) => state.setPickerSearch(e.target.value)}
            placeholder="Search Batman, Rossi, Supra..."
            aria-label="Search split poster artworks"
            className="w-full px-3.5 py-2 rounded-lg bg-graphite border border-smoke text-xs font-mono text-bone placeholder:text-ash"
          />
          <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
            {SPLIT_FAMILY_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => state.setFamilyFilter(f.id)}
                className={`px-3 py-1 rounded-full font-mono text-[10px] uppercase whitespace-nowrap border ${
                  state.familyFilter === f.id
                    ? 'bg-cobalt border-cobalt text-bone font-bold'
                    : 'bg-graphite border-smoke text-ash'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
          {state.filteredArtworks.map((art) => {
            const isSelected = !state.uploadedImage && state.selectedArtwork?.slug === art.slug;
            return (
              <button
                key={art.slug}
                type="button"
                onClick={() => {
                  state.selectCuratedArtwork(art);
                  window.scrollTo({ top: 120, behavior: 'smooth' });
                }}
                className={`text-left rounded-lg overflow-hidden border bg-graphite ${
                  isSelected ? 'border-cobalt ring-1 ring-cobalt' : 'border-smoke/40'
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-charcoal relative">
                  <img
                    src={art.cdnUrl}
                    alt={art.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-2">
                  <p className="font-mono text-[10px] text-bone truncate font-semibold">
                    {art.name}
                  </p>
                  <p className="font-mono text-[9px] text-ash">{formatPrice(art.basePrice)}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {arOpen && (
        <ErrorBoundary>
          <Suspense fallback={null}>
            <ArRoomPreview
              panels={state.panelsData.map((p) => ({
                ...p,
                gradient: SAMPLE_GRADIENT,
                imageSrc: state.activeImageSrc,
              }))}
              layoutStyle={state.layoutStyle}
              orientation={state.orientation}
              isOpen={arOpen}
              onClose={() => setArOpen(false)}
            />
          </Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
}
