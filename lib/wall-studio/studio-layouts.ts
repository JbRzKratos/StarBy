import { FREGORO_LAYOUTS } from './layouts-data';
const STUDIO_LAYOUT_IDS = [
  // 16 Official Catalog Hybrid Split + Frame Combos
  'hybrid-stepped-triptych-flank-5',
  'hybrid-stepped-triptych-crown-7',
  'hybrid-stepped-wave-flank-9',
  'hybrid-stepped-wave-heritage-11',
  'hybrid-grid2x2-heritage-6',
  'hybrid-grid3x2-panoramic-10',
  'hybrid-grid3x3-matrix-11',
  'hybrid-classic3-horizon-sandwich-9',
  'hybrid-classic4-cinema-8',
  'hybrid-classic5-grand-panorama-9',
  'hybrid-vertical3-totem-flank-7',
  'hybrid-vertical4-monolith-8',
  'hybrid-stepped-triptych-quadwing-9',
  'hybrid-grid2x2-windowpane-8',
  'hybrid-classic3-cinema-a3-7',
  'hybrid-vertical5-spire-11',
  // 7 Curated Gallery Walls
  'compact-01',
  'classic-02',
  'studio-03',
  'matrix-3x3-18',
  'salon-asymmetric-19',
  'vertical-tower-21',
  'quad-accent-22',
];
export const STUDIO_LAYOUTS = FREGORO_LAYOUTS.filter(
  (layout) =>
    (STUDIO_LAYOUT_IDS.includes(layout.id) || layout.id.startsWith('wall-')) &&
    layout.published !== false,
);
