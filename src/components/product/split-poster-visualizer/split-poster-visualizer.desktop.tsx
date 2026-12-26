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

export function SplitPosterVisualizerDesktop() {
  const state = useSplitPosterVisualizerState(false);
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
          const ox = (c - (state.gridConfig.cols - 1) / 2) * 16;
          const oy = (r - (state.gridConfig.rows - 1) / 2) * 16;
          tl.to(panel, { x: ox, y: oy, duration: 0.5, ease: 'power2.out' }, 0);
        } else if (state.layoutStyle === 'stepped' || state.orientation === 'vertical') {
          const pCount =
            state.layoutStyle === 'stepped' ? (state.panelCount === 5 ? 5 : 3) : state.panelCount;
          const ox = (i - (pCount - 1) / 2) * 16;
          tl.to(panel, { x: ox, y: -6, duration: 0.5, ease: 'power2.out' }, 0);
        } else {
          const oy = (i - (state.panelCount - 1) / 2) * 16;
          tl.to(panel, { y: oy, x: -6, duration: 0.5, ease: 'power2.out' }, 0);
        }
      });

      const container = panelsRef.current;
      const onEnter = () => tl.play();
      const onLeave = () => tl.reverse();
      container.addEventListener('mouseenter', onEnter);
      container.addEventListener('mouseleave', onLeave);

      return () => {
        container.removeEventListener('mouseenter', onEnter);
        container.removeEventListener('mouseleave', onLeave);
      };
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
    <div ref={containerRef} className="space-y-10">
      {/* Selected Artwork & Price Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-smoke/60 bg-graphite/60 rounded-xl px-6 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-0.5 rounded-full bg-cobalt/15 border border-cobalt/40 text-cobalt font-mono text-[10px] uppercase tracking-wider font-bold">
              {state.uploadedImage
                ? 'Custom Upload'
                : state.selectedArtwork?.familyLabel || 'Split Wall Art'}
            </span>
            <span className="font-mono text-xs text-ash">
              {state.activeSplitTypeOption?.label} · {state.activeSplitTypeOption?.description}
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-bone">
            {state.uploadedImage
              ? 'Your Custom Split Poster'
              : state.selectedArtwork?.name || 'Split Poster Preview'}
          </h2>
        </div>

        <div className="text-right">
          <div className="font-mono text-3xl font-bold text-bone">
            {formatPrice(state.currentPrice)}
          </div>
          <div className="font-mono text-[11px] text-ash">
            {state.finish === 'gloss' ? '300 GSM Gloss Finish' : '300 GSM Smooth Matte'} · Incl. taxes
          </div>
        </div>
      </div>

      {/* Type & Finish Controls ONLY */}
      <div className="flex flex-wrap items-center gap-6 pb-2">
        {/* Split Layout Type */}
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono text-caption text-ash uppercase tracking-wider">Type:</span>
          <div className="flex border border-smoke rounded-md overflow-hidden">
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
                className={`px-3.5 py-1.5 font-mono text-caption uppercase tracking-wider transition-colors border-l first:border-l-0 border-smoke ${
                  state.layoutStyle === s
                    ? 'bg-cobalt text-bone font-bold'
                    : 'bg-graphite text-ash hover:text-pearl'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {state.layoutStyle === 'classic' && (
          <>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono text-caption text-ash uppercase tracking-wider">Split:</span>
              <div className="flex border border-smoke rounded-md overflow-hidden">
                <button
                  type="button"
                  onClick={() => state.setOrientation('vertical')}
                  className={`px-3 py-1.5 font-mono text-caption uppercase tracking-wider transition-colors border-r border-smoke ${
                    state.orientation === 'vertical' ? 'bg-cobalt text-bone font-bold' : 'bg-graphite text-ash hover:text-pearl'
                  }`}
                >
                  Side-by-Side
                </button>
                <button
                  type="button"
                  onClick={() => state.setOrientation('horizontal')}
                  className={`px-3 py-1.5 font-mono text-caption uppercase tracking-wider transition-colors ${
                    state.orientation === 'horizontal' ? 'bg-cobalt text-bone font-bold' : 'bg-graphite text-ash hover:text-pearl'
                  }`}
                >
                  Top-to-Bottom
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono text-caption text-ash uppercase tracking-wider">Panels:</span>
              <div className="flex gap-2">
                {CLASSIC_PANELS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => state.setPanelCount(n)}
                    className={`w-9 h-9 border font-mono text-body-sm flex items-center justify-center transition-colors rounded-md ${
                      state.panelCount === n
                        ? 'border-cobalt text-cobalt bg-cobalt/10 font-bold'
                        : 'border-smoke text-ash hover:text-pearl'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {state.layoutStyle === 'stepped' && (
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-caption text-ash uppercase tracking-wider">Panels:</span>
            <div className="flex gap-2">
              {STEPPED_PANELS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => state.setPanelCount(n)}
                  className={`w-9 h-9 border font-mono text-body-sm flex items-center justify-center transition-colors rounded-md ${
                    (state.panelCount === 5 ? 5 : 3) === n
                      ? 'border-cobalt text-cobalt bg-cobalt/10 font-bold'
                      : 'border-smoke text-ash hover:text-pearl'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}

        {state.layoutStyle === 'grid' && (
          <>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono text-caption text-ash uppercase tracking-wider">Grid:</span>
              <div className="flex border border-smoke rounded-md overflow-hidden">
                {GRID_OPTIONS.map((opt) => {
                  const isActive =
                    state.gridConfig.cols === opt.cols && state.gridConfig.rows === opt.rows;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => state.setGridConfig({ cols: opt.cols, rows: opt.rows })}
                      className={`px-3 py-1.5 font-mono text-caption uppercase tracking-wider transition-colors border-l first:border-l-0 border-smoke ${
                        isActive ? 'bg-cobalt text-bone font-bold' : 'bg-graphite text-ash hover:text-pearl'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono text-caption text-ash uppercase tracking-wider">Tile:</span>
              <div className="flex border border-smoke rounded-md overflow-hidden">
                <button
                  type="button"
                  onClick={() => state.setOrientation('vertical')}
                  className={`px-3 py-1.5 font-mono text-caption uppercase tracking-wider transition-colors border-r border-smoke ${
                    state.orientation === 'vertical' ? 'bg-cobalt text-bone font-bold' : 'bg-graphite text-ash hover:text-pearl'
                  }`}
                >
                  Portrait
                </button>
                <button
                  type="button"
                  onClick={() => state.setOrientation('horizontal')}
                  className={`px-3 py-1.5 font-mono text-caption uppercase tracking-wider transition-colors ${
                    state.orientation === 'horizontal' ? 'bg-cobalt text-bone font-bold' : 'bg-graphite text-ash hover:text-pearl'
                  }`}
                >
                  Landscape
                </button>
              </div>
            </div>
          </>
        )}

        {/* Finish Selector (Matte vs Gloss Only) */}
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono text-caption text-ash uppercase tracking-wider">Finish:</span>
          <div className="flex border border-smoke rounded-md overflow-hidden">
            <button
              type="button"
              onClick={() => state.setFinish('matte')}
              className={`px-3.5 py-1.5 font-mono text-caption uppercase tracking-wider transition-colors border-r border-smoke ${
                state.finish === 'matte'
                  ? 'bg-cobalt text-bone font-bold'
                  : 'bg-graphite text-ash hover:text-pearl'
              }`}
            >
              Matte Finish ({formatPrice(state.currentMattePrice)})
            </button>
            <button
              type="button"
              onClick={() => state.setFinish('gloss')}
              className={`px-3.5 py-1.5 font-mono text-caption uppercase tracking-wider transition-colors ${
                state.finish === 'gloss'
                  ? 'bg-cobalt text-bone font-bold'
                  : 'bg-graphite text-ash hover:text-pearl'
              }`}
            >
              Gloss Finish (+₹{state.glossSurcharge})
            </button>
          </div>
        </div>
      </div>

      {/* Live Multi-Panel Canvas */}
      <div className="bg-graphite border border-smoke rounded-xl p-8 md:p-12 overflow-hidden flex flex-col items-center justify-center min-h-[560px] relative">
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
            gap: '8px',
          }}
          data-cursor-hover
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

        <div className="absolute bottom-5 font-mono text-caption text-ash">
          Hover over panels to preview wall gap spacing
        </div>
      </div>

      {/* Exact Physical Size & Wall Coverage Breakdown */}
      {state.activeSplitTypeOption && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border border-smoke/50 bg-[#121215] rounded-xl px-6 py-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-cobalt font-bold block">
              Overall Wall Size
            </span>
            <p className="font-mono text-sm font-bold text-bone mt-1">
              {state.activeSplitTypeOption.overallSizeIn}{' '}
              <span className="text-xs font-normal text-ash">
                ({state.activeSplitTypeOption.overallSizeCm})
              </span>
            </p>
          </div>
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-cobalt font-bold block">
              Individual Panels
            </span>
            <p className="font-mono text-xs text-pearl mt-1">
              {state.activeSplitTypeOption.panelSizeDetail}
            </p>
          </div>
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-cobalt font-bold block">
              Print Spec &amp; Ratio
            </span>
            <p className="font-mono text-xs text-pearl mt-1">
              {state.activeSplitTypeOption.aspectRatioLabel} Aspect · 300 GSM{' '}
              {state.finish === 'gloss' ? 'Gloss (+₹20)' : 'Smooth Matte'}
            </p>
          </div>
        </div>
      )}

      {/* Action Bar: Upload | AR View in Room | Add to Cart */}
      <div className="flex flex-col lg:flex-row gap-4">
        <input
          type="file"
          accept="image/png, image/jpeg, image/webp"
          className="hidden"
          ref={fileInputRef}
          onChange={state.handleFileUpload}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex-1 border border-smoke rounded-lg px-6 py-4 flex items-center justify-between hover:border-cobalt transition-colors cursor-pointer bg-graphite text-left"
        >
          <div>
            <p className="font-mono text-body-sm text-pearl">
              {state.uploadedImage ? 'Change Uploaded Photo' : 'Upload Your Own Photo'}
            </p>
            <p className="font-mono text-caption text-ash mt-1">
              {state.uploadedImage ? 'Custom artwork active' : 'Or pick any of the 52 split designs below'}
            </p>
          </div>
          <span className="font-mono text-caption text-cobalt uppercase">Browse →</span>
        </button>

        <button
          type="button"
          onClick={() => setArOpen(true)}
          className="px-6 py-4 border border-smoke bg-graphite text-pearl font-mono text-caption uppercase tracking-widest hover:border-cobalt hover:text-cobalt transition-colors rounded-lg shrink-0 flex items-center gap-2 cursor-pointer"
        >
          <svg
            width="16"
            height="16"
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
          View in Room (AR)
        </button>

        <button
          type="button"
          onClick={state.handleOrderPrint}
          className="px-10 py-4 bg-cobalt text-bone font-mono text-caption font-bold uppercase tracking-widest hover:bg-cobalt/90 transition-colors rounded-lg shrink-0 cursor-pointer shadow-lg shadow-cobalt/20"
        >
          Add to Cart — {formatPrice(state.currentPrice)}
        </button>
      </div>

      {/* Curated Split Poster Picker (All 52 Artworks) */}
      <section className="pt-8 border-t border-smoke/50 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] text-cobalt uppercase tracking-widest block">
              Curated Split Gallery ({state.filteredArtworks.length})
            </span>
            <h3 className="font-display text-2xl font-bold text-bone">
              Select a Split Poster Artwork
            </h3>
          </div>

          <input
            type="search"
            value={state.pickerSearch}
            onChange={(e) => state.setPickerSearch(e.target.value)}
            placeholder="Search Batman, Rossi, Supra, Spider-Man..."
            aria-label="Search split poster artworks"
            className="w-full md:w-72 px-4 py-2 rounded-lg bg-graphite border border-smoke text-xs font-mono text-bone placeholder:text-ash focus:outline-none focus:border-cobalt"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {SPLIT_FAMILY_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => state.setFamilyFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-full font-mono text-[11px] uppercase tracking-wider border transition-colors ${
                state.familyFilter === f.id
                  ? 'bg-cobalt border-cobalt text-bone font-bold'
                  : 'bg-graphite border-smoke text-ash hover:text-bone'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 max-h-[520px] overflow-y-auto pr-1">
          {state.filteredArtworks.map((art) => {
            const isSelected = !state.uploadedImage && state.selectedArtwork?.slug === art.slug;
            return (
              <button
                key={art.slug}
                type="button"
                onClick={() => state.selectCuratedArtwork(art)}
                className={`group text-left rounded-xl overflow-hidden border transition-all bg-graphite ${
                  isSelected
                    ? 'border-cobalt ring-2 ring-cobalt/40 shadow-lg'
                    : 'border-smoke/40 hover:border-pearl/60'
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-charcoal relative">
                  <img
                    src={art.cdnUrl}
                    alt={art.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 font-mono text-[9px] text-bone uppercase">
                    {art.familyLabel.replace(' Split', '')}
                  </span>
                </div>
                <div className="p-2.5">
                  <p className="font-mono text-[11px] text-bone truncate font-semibold">
                    {art.name}
                  </p>
                  <p className="font-mono text-[10px] text-ash mt-0.5">
                    From {formatPrice(art.basePrice)}
                  </p>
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
