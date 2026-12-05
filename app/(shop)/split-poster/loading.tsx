import { StudioLoadingScreen } from '@/components/ui/studio-loading-screen';

export default function SplitPosterLoading() {
  return (
    <StudioLoadingScreen
      title="SPLIT POSTER STUDIO"
      subtitle="Preparing multi-panel visualizer, framing options and calibration"
      gridCount={6}
    />
  );
}
