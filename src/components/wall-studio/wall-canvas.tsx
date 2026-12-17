'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, Scan, LockKeyhole } from 'lucide-react';
import { useWallStudioStore } from '@/lib/wall-studio/store';
import {
  fitStage,
  getRoomCompositionBox,
  getCompositionBounds,
  getArtworkChoices,
  ROOM_SCENE,
  WALL_BACKGROUND_COLOR,
} from '@/lib/wall-studio/scene-geometry';
import { WallSlotItem } from './wall-slot-item';

export function WallCanvas() {
  const {
    currentLayout,
    selections,
    activeSlotId,
    viewMode,
    setActiveSlot,
    isPickerOpen,
    toggleLockSlot,
    removeSlotArtwork,
    openPickerForSlot,
    openCustomUploadForSlot,
  } = useWallStudioStore();
  const [showRoom, setShowRoom] = useState(true);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ width: 900, height: 600 });
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(([entry]) =>
      setSpace({ width: entry.contentRect.width, height: entry.contentRect.height }),
    );
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const bounds = useMemo(() => getCompositionBounds(currentLayout), [currentLayout]);

  const compositionAspect = useMemo(() => {
    const w = bounds.width * currentLayout.wallWidthMm;
    const h = bounds.height * currentLayout.wallHeightMm;
    return h > 0 ? w / h : currentLayout.wallWidthMm / currentLayout.wallHeightMm;
  }, [bounds, currentLayout]);

  const isRoom = showRoom && viewMode !== 'print-map' && !(isPickerOpen && space.width < 600);
  const ratio = isRoom ? ROOM_SCENE.width / ROOM_SCENE.height : compositionAspect;
  const stage = fitStage(Math.max(1, space.width - 24), Math.max(1, space.height - 24), ratio);

  const box = useMemo(() => {
    if (isRoom) {
      return getRoomCompositionBox(currentLayout);
    }
    // In Focus mode, zoom into the poster composition so it fills ~92% of stage
    const padding = 0.04;
    const width = (1 - 2 * padding) / bounds.width;
    const height = (1 - 2 * padding) / bounds.height;
    return {
      x: padding - bounds.x * width,
      y: padding - bounds.y * height,
      width,
      height,
    };
  }, [isRoom, currentLayout, bounds]);
  const choices = getArtworkChoices(currentLayout);
  const filled = currentLayout.slots.filter((slot) => !!selections[slot.id]?.imageUrl).length;
  return (
    <section
      aria-label="Your poster wall preview"
      className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      style={{ backgroundColor: WALL_BACKGROUND_COLOR }}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 px-3 pt-2 sm:px-6 sm:pt-3">
        <div className="flex items-center gap-1.5 text-[10px] text-white/65 sm:text-xs">
          <LockKeyhole size={12} />
          <span>Fixed placement · {currentLayout.coverageLabel}</span>
        </div>
        <div className="flex rounded-full border border-white/15 bg-black/25 p-0.5">
          {[
            { room: true, label: 'Room', Icon: ImageIcon },
            { room: false, label: 'Focus', Icon: Scan },
          ].map(({ room, label, Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => setShowRoom(room)}
              aria-pressed={showRoom === room}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] ${showRoom === room ? 'bg-white text-black' : 'text-white/55 hover:text-white'}`}
            >
              <Icon size={12} />
              {label}
            </button>
          ))}
        </div>
      </div>
      <div
        ref={viewportRef}
        className="flex min-h-0 flex-1 items-center justify-center overflow-hidden"
        onClick={() => setActiveSlot(null)}
      >
        <div
          className="relative shrink-0 overflow-hidden rounded-lg shadow-2xl"
          style={{ ...stage, backgroundColor: WALL_BACKGROUND_COLOR }}
          data-wall-preview
        >
          {isRoom && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={ROOM_SCENE.src}
              alt="Charcoal studio wall with a walnut desk and warm lamp"
              crossOrigin="anonymous"
              className="pointer-events-none absolute inset-0 h-full w-full"
              draggable={false}
            />
          )}
          <div
            className="absolute"
            style={{
              left: `${box.x * 100}%`,
              top: `${box.y * 100}%`,
              width: `${box.width * 100}%`,
              height: `${box.height * 100}%`,
            }}
          >
            {currentLayout.slots.map((slot, index) => (
              <WallSlotItem
                key={slot.id}
                slot={slot}
                selection={selections[slot.id]}
                splitGroup={currentLayout.splitGroups.find(
                  (group) => group.splitGroupId === slot.splitGroupId,
                )}
                groupSlots={
                  slot.splitGroupId
                    ? currentLayout.slots.filter((item) => item.splitGroupId === slot.splitGroupId)
                    : undefined
                }
                isActive={activeSlotId === slot.id}
                onSelect={openPickerForSlot}
                onToggleLock={toggleLockSlot}
                onRemove={removeSlotArtwork}
                onOpenCustomUpload={openCustomUploadForSlot}
                isPrintMapMode={viewMode === 'print-map'}
                panelNumber={index + 1}
                isRoomPreview={isRoom}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="hidden shrink-0 items-center justify-between gap-2 px-3 pb-2 sm:flex text-[10px] text-white/50 sm:px-6 sm:pb-3">
        <p aria-live="polite">
          {filled === currentLayout.slots.length
            ? 'Your wall is ready. Tap any poster to make a change.'
            : `${filled} of ${currentLayout.physicalPrintCount} prints filled · tap a + to choose`}
        </p>
        <span className="hidden sm:inline">
          {choices.length} designs · {currentLayout.physicalPrintCount} prints
        </span>
      </div>
    </section>
  );
}
