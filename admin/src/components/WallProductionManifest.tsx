import { ArrowUpRightFromSquare, Printer } from '@gravity-ui/icons';

export function WallProductionManifest({ customization }: { customization: Record<string, any> }) {
  const slots = Array.isArray(customization.slots)
    ? customization.slots
    : Array.isArray(customization.prints)
      ? customization.prints
      : [];

  if (slots.length === 0) return null;

  return (
    <div className="mt-4 rounded-xl border border-white/10 bg-black/30 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#3B5EFF]">
          Wall Production Manifest ({slots.length} prints)
        </span>
        <span className="text-[11px] font-mono text-[#8C8C96]">
          Layout: {customization.layoutName || customization.layoutId || 'Custom'}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {slots.map((print: Record<string, any>, idx: number) => (
          <div
            key={idx}
            className="flex items-center gap-3 p-2.5 rounded-lg bg-[#16161A] border border-white/10"
          >
            {print.imageUrl && (
              <img
                src={print.imageUrl}
                alt={print.title || `Print ${idx + 1}`}
                className="w-12 h-16 object-cover rounded border border-white/10 shrink-0"
              />
            )}
            <div className="min-w-0 flex-1 text-xs font-mono space-y-1">
              <p className="font-semibold text-white truncate">{print.title || `Slot ${idx + 1}`}</p>
              <p className="text-[#8C8C96]">
                {print.physicalSize || print.size || 'A4'} · {print.orientation || 'portrait'}
              </p>
              {print.imageUrl && (
                <a
                  href={print.imageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#3B5EFF] hover:underline inline-flex items-center gap-1 font-semibold"
                >
                  <Printer className="w-3 h-3" /> Artwork <ArrowUpRightFromSquare className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
