export type DesignPlacementTarget =
  | 'front'
  | 'back'
  | 'left-chest'
  | 'right-chest'
  | 'front-center'
  | 'full-front'
  | 'back-collar'
  | 'back-center'
  | 'full-back'
  | 'left-sleeve'
  | 'right-sleeve'
  | 'bottom-hem'
  | 'sleeve';

export type DesignScalePreset = 'compact' | 'standard' | 'oversized';

export interface SavedPlacementItem {
  u: number;
  v: number;
  uvWidth: number;
  uvHeight?: number;
  scale: number;
  rotation: number;
  regionId: 'front' | 'back';
  placementTarget?: string;
  scalePreset?: string;
  hidden?: boolean;
  removed?: boolean;
  opacity?: number;
  includedArtIds?: string[];
  savedAt?: string;
}

export interface DesignArtworkOption {
  id: string;
  fileName: string;
  name: string;
  suggestedPlacement: DesignPlacementTarget;
  colorHint?: 'black' | 'white' | 'any';
  originalPath?: string;
  originalObjectKey?: string;
  thumbnailObjectKey?: string;
  previewObjectKey?: string;
  cdnThumbnailUrl?: string;
  previewUrl: string;
  studioPreviewUrl: string;
  calibratedPlacement?: SavedPlacementItem | null;
  removed?: boolean;
  hidden?: boolean;
}

export interface ClothingDesignEntry {
  id: string;
  folder?: string;
  name: string;
  category: 'tees' | 'hoodies' | 'apparel' | string;
  tags: string[];
  basePrice?: number;
  price?: number;
  sizes?: string[];
  sizePrices?: Record<string, number> | null;
  artworks: DesignArtworkOption[];
  defaultArtworkId: string;
  defaultSurface: 'front' | 'back' | 'sleeve';
  availableSurfaces: ('front' | 'back' | 'sleeve')[];
  previewUrl: string;
  studioPreviewUrl: string;
  cdnThumbnailUrl?: string;
  compatibleGarments: string[];
  status?: 'active' | 'archived' | string;
  createdAt?: string;
  updatedAt?: string;
}
