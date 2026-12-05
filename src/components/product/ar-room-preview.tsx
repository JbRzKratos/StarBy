import * as React from 'react';
import { createPortal } from 'react-dom';
import { X, Camera, Sparkles } from 'lucide-react';

interface Panel {
  width: string;
  height: string;
  bgPosition: string;
  bgSize: string;
  gradient: string;
  imageSrc?: string | null;
  gridCol?: number;
  gridRow?: number;
}

interface ArRoomPreviewProps {
  panels: Panel[];
  isOpen: boolean;
  onClose: () => void;
}

export function ArRoomPreview({ panels, isOpen, onClose }: ArRoomPreviewProps) {
  const [mounted, setMounted] = React.useState(false);
  const [wallTone, setWallTone] = React.useState<'concrete' | 'gallery' | 'charcoal'>('concrete');
  const [scalePct, setScalePct] = React.useState(70);
  const [cameraActive, setCameraActive] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      Tawk_API?: { hideWidget?: () => void; showWidget?: () => void };
    };
    if (isOpen) {
      document.body.classList.add('ar-active');
      try {
        win.Tawk_API?.hideWidget?.();
      } catch {
        // Ignore
      }
    } else {
      document.body.classList.remove('ar-active');
      try {
        win.Tawk_API?.showWidget?.();
      } catch {
        // Ignore
      }
    }
    return () => {
      document.body.classList.remove('ar-active');
      try {
        win.Tawk_API?.showWidget?.();
      } catch {
        // Ignore
      }
    };
  }, [isOpen]);

  React.useEffect(() => {
    if (!isOpen || !cameraActive) return;
    let stream: MediaStream | null = null;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'environment' } })
      .then((s) => {
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => setCameraActive(false));
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [isOpen, cameraActive]);

  if (!mounted || !isOpen) return null;

  const wallBg =
    wallTone === 'gallery'
      ? 'bg-gradient-to-b from-[#EDEAE4] via-[#DFDBD2] to-[#C8C3B9]'
      : wallTone === 'charcoal'
        ? 'bg-gradient-to-b from-[#17181D] via-[#111216] to-[#0A0A0D]'
        : 'bg-gradient-to-b from-[#2E3036] via-[#23252A] to-[#17181C]';

  const isGrid = panels.some((p) => p.gridCol !== undefined);
  const cols = isGrid ? Math.max(...panels.map((p) => (p.gridCol ?? 0) + 1)) : panels.length;

  return createPortal(
    <div id="xr-overlay" className="fixed inset-0 z-[99995] bg-black/95 flex flex-col">
      <header className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#0E0E10]">
        <div className="flex items-center gap-2 font-mono text-xs text-white">
          <Sparkles className="w-4 h-4 text-[#3B5EFF]" />
          <span className="uppercase tracking-widest font-bold">Room Wall Preview</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCameraActive((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border font-mono text-[10px] uppercase tracking-wider flex items-center gap-1.5 ${
              cameraActive
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{cameraActive ? 'Live Camera On' : 'Use Live Camera'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            aria-label="Close room preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className={`relative flex-1 overflow-hidden flex items-center justify-center p-6 ${wallBg}`}>
        {cameraActive && (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        <div
          className="relative z-10 flex items-center justify-center transition-transform duration-200"
          style={{
            transform: `scale(${scalePct / 100})`,
            display: isGrid ? 'grid' : 'flex',
            gridTemplateColumns: isGrid ? `repeat(${cols}, auto)` : undefined,
            gap: '10px',
          }}
        >
          {panels.map((p, idx) => (
            <div
              key={idx}
              style={{
                width: p.width,
                height: p.height,
                backgroundImage: p.imageSrc ? `url(${p.imageSrc})` : p.gradient,
                backgroundPosition: p.bgPosition,
                backgroundSize: p.bgSize,
              }}
              className="rounded-sm border border-black/30 shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
            />
          ))}
        </div>
      </div>

      <div className="px-4 sm:px-6 py-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] bg-[#0E0E10] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-2">
          {(['concrete', 'gallery', 'charcoal'] as const).map((tone) => (
            <button
              key={tone}
              type="button"
              onClick={() => setWallTone(tone)}
              className={`px-3 py-1.5 rounded-lg border font-mono text-[10px] uppercase tracking-wider ${
                wallTone === tone
                  ? 'border-[#3B5EFF] bg-[#3B5EFF]/20 text-white'
                  : 'border-white/10 text-white/60'
              }`}
            >
              {tone} Wall
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 font-mono text-xs text-white/70">
          <span>Scale: {scalePct}%</span>
          <input
            type="range"
            min={35}
            max={105}
            value={scalePct}
            onChange={(e) => setScalePct(Number(e.target.value))}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
