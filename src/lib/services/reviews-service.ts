export interface HomeReviewItem {
  id: string;
  name: string;
  handle: string;
  title?: string;
  quote: string;
  product: string;
  productSlug?: string;
  categorySlug?: string;
  rating: number;
  createdAt: string;
}

export function getPositiveHomeReviews(): HomeReviewItem[] {
  return [
    {
      id: 'rev-1',
      name: 'Aarav Menon',
      handle: '@aarav.menon',
      title: 'Unreal Heavyweight Drape',
      quote:
        'The fabric weight is unreal — drapes like luxury streetwear and the print edges are razor sharp.',
      product: '240 GSM Oversized French Terry Tee',
      productSlug: 'plain-oversized-tee',
      categorySlug: 'tees',
      rating: 5,
      createdAt: '2026-01-10T10:00:00.000Z',
    },
    {
      id: 'rev-2',
      name: 'Diya Nair',
      handle: '@diya.space',
      title: 'Millimeter-Exact Wall Layout',
      quote:
        'Used the Wall Studio to map my whole bedroom wall first. Every panel aligned down to the millimeter.',
      product: 'Tommy Shelby — Crimson Split',
      productSlug: 'split-5-stepped-tommy-shelby-peaky-blinders-crimson-split-c500f4',
      categorySlug: 'split-posters',
      rating: 5,
      createdAt: '2026-01-12T10:00:00.000Z',
    },
    {
      id: 'rev-3',
      name: 'Rohan Kulkarni',
      handle: '@rohan.k',
      title: 'Clean 3D Placement to Doorstep',
      quote:
        'Previewed my custom placement in 3D, ordered Monday, arrived Thursday. Best print studio in India.',
      product: '300 GSM Heavyweight Studio Hoodie',
      productSlug: 'plain-hoodie',
      categorySlug: 'hoodies',
      rating: 5,
      createdAt: '2026-01-15T10:00:00.000Z',
    },
  ];
}
