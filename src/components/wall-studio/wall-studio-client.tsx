'use client';

import dynamic from 'next/dynamic';

// Drafts, device-sized canvases and image editing are browser-owned state.
// Keep the initial HTML independent of a previous shopper's saved wall.
export const WallStudioClient = dynamic(
  () => import('./wall-studio-editor').then((module) => module.WallStudioEditor),
  {
    ssr: false,
    loading: () => (
      <div role="status" className="flex h-[100dvh] items-center justify-center bg-[#090A0C] text-sm text-white/50">
        Loading your wall studio…
      </div>
    ),
  },
);
