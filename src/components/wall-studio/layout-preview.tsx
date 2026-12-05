import type { WallLayoutData } from '@/lib/wall-studio/types';

export function LayoutPreview({ layout }: { layout: WallLayoutData }) {
  return (
    <svg
      viewBox={`0 0 ${layout.wallWidthMm} ${layout.wallHeightMm}`}
      className="h-full w-full"
      aria-hidden="true"
    >
      {layout.slots.map((slot) => (
        <rect
          key={slot.id}
          x={slot.x * layout.wallWidthMm}
          y={slot.y * layout.wallHeightMm}
          width={slot.width * layout.wallWidthMm}
          height={slot.height * layout.wallHeightMm}
          rx="3"
          fill={slot.splitGroupId ? '#7890ff' : '#e9e3d8'}
        />
      ))}
    </svg>
  );
}
