import { StudioLoadingScreen } from '@/components/ui/studio-loading-screen';

export default function ShopLoading() {
  return (
    <StudioLoadingScreen
      title="STUDIO CATALOGUE"
      subtitle="Loading high-resolution bespoke apparel, split posters & archival prints"
      gridCount={8}
    />
  );
}
