import type {
  PosterArtworkData,
  WallSlot,
  WallLayoutData,
  PosterAspectRatio,
  SlotSelection,
} from './types';

export interface SlotPosterRule {
  mode:
    | 'single-portrait'
    | 'single-landscape'
    | 'single-square'
    | 'stepped-3'
    | 'stepped-5'
    | 'classic-horizontal'
    | 'grid-split'
    | 'vertical-split'
    | 'unsupported';
  strict: boolean;
  primaryRatios: PosterAspectRatio[];
  secondaryRatios: PosterAspectRatio[];
  badgeLabel: string;
  helperText: string;
}

// Explicit catalog metadata is authoritative. Never infer a multi-panel ratio from orientation alone.
export function getArtworkAspectRatio(artwork: PosterArtworkData): PosterAspectRatio | undefined {
  if (artwork.aspectRatio) return artwork.aspectRatio;
  if (artwork.isSplitCompatible) return undefined;
  return artwork.orientation === 'portrait'
    ? '5:7'
    : artwork.orientation === 'landscape'
      ? '7:5'
      : '1:1';
}

function rule(
  mode: SlotPosterRule['mode'],
  ratio: PosterAspectRatio | undefined,
  label: string,
): SlotPosterRule {
  return {
    mode,
    strict: true,
    primaryRatios: ratio ? [ratio] : [],
    secondaryRatios: [],
    badgeLabel: ratio ? `${label} · ${ratio}` : label,
    helperText: ratio
      ? `Only ${ratio} artwork is shown for this ${label.toLowerCase()}. Placement stays fixed.`
      : 'This format needs an explicit ratio before artwork can be applied.',
  };
}

/** Match the whole artwork, not one sheet or the gaps between sheets. */
export function getSlotPosterRule(slot: WallSlot, layout: WallLayoutData): SlotPosterRule {
  if (!slot.splitGroupId) {
    if (slot.orientation === 'square') return rule('single-square', '1:1', 'Square print');
    const portrait = slot.orientation === 'portrait';
    return rule(
      portrait ? 'single-portrait' : 'single-landscape',
      portrait ? '5:7' : '7:5',
      `${slot.size} ${portrait ? 'portrait' : 'landscape'} print`,
    );
  }
  const group = layout.splitGroups.find((item) => item.splitGroupId === slot.splitGroupId);
  const panels = layout.slots.filter((item) => item.splitGroupId === slot.splitGroupId);
  if (!group || panels.length !== group.panelCount)
    return rule('unsupported', undefined, 'Incomplete panel format');
  const stepped = group.staggered || /stepped/i.test(group.name);
  if (stepped) {
    if (group.panelCount === 3) return rule('stepped-3', '19:11', '3-panel stepped split');
    if (group.panelCount === 5) return rule('stepped-5', '44:21', '5-panel stepped split');
    return rule('unsupported', undefined, 'Unsupported stepped split');
  }
  // Use panel arrangement instead of a layout title, which may describe supporting prints.
  const countCoordinates = (axis: 'x' | 'y') => {
    const sorted = panels.map((panel) => panel[axis]).sort((a, b) => a - b);
    return sorted.filter((value, index) => !index || value - sorted[index - 1] > 0.002).length;
  };
  const columns = countCoordinates('x');
  const rows = countCoordinates('y');
  const portrait = panels[0].physicalHeightMm > panels[0].physicalWidthMm;
  if (columns > 1 && rows > 1) {
    const key = `${columns}x${rows}`;
    const ratios: Record<string, PosterAspectRatio> = portrait
      ? { '2x2': '5:7', '3x2': '17:16', '3x3': '5:7' }
      : { '2x2': '7:5', '3x2': '17:8', '3x3': '7:5' };
    return rule(
      'grid-split',
      ratios[key],
      `${columns} × ${rows} ${portrait ? 'portrait' : 'landscape'} grid`,
    );
  }
  if (columns === 1 && rows === 2 && !portrait)
    return rule('grid-split', '5:7', '2-panel landscape stack');
  if (columns === 1) {
    const ratios: Record<number, PosterAspectRatio> = { 3: '4:17', 4: '3:17', 5: '1:7' };
    // The supported classic vertical formats use portrait sheets.
    return rule(
      'vertical-split',
      portrait ? ratios[group.panelCount] : undefined,
      `${group.panelCount}-panel vertical split`,
    );
  }
  const ratios: Record<number, PosterAspectRatio> = { 3: '17:8', 4: '17:6', 5: '7:2' };
  return rule(
    'classic-horizontal',
    portrait ? ratios[group.panelCount] : undefined,
    `${group.panelCount}-panel horizontal split`,
  );
}

export function isArtworkCompatibleWithSlot(
  artwork: PosterArtworkData,
  slot: WallSlot,
  layout: WallLayoutData,
): boolean {
  const requirement = getSlotPosterRule(slot, layout);
  const ratio = getArtworkAspectRatio(artwork);
  if (!ratio || !requirement.primaryRatios.includes(ratio)) return false;
  if (!slot.splitGroupId) {
    return (
      !artwork.isSplitCompatible &&
      artwork.orientation === slot.orientation &&
      artwork.availableSizes.includes(slot.size)
    );
  }
  // A grid can split a matching flat single image, e.g. 5:7 into a 2x2 portrait grid.
  return requirement.mode === 'grid-split' || artwork.isSplitCompatible;
}

export function filterAndRankArtworksForSlot(
  artworks: PosterArtworkData[],
  slot: WallSlot,
  layout: WallLayoutData,
  themeSlug?: string,
  searchQuery?: string,
): PosterArtworkData[] {
  const query = searchQuery?.trim().toLowerCase();
  return artworks
    .filter(
      (artwork) =>
        isArtworkCompatibleWithSlot(artwork, slot, layout) &&
        (!themeSlug || themeSlug === 'all' || artwork.themeSlug === themeSlug) &&
        (!query ||
          [artwork.title, artwork.themeSlug, ...artwork.tags].some((value) =>
            value.toLowerCase().includes(query),
          )),
    )
    .sort((a, b) => Number(b.featured || false) - Number(a.featured || false));
}

/** Remove stale or incompatible preset/draft picks without silently substituting a different artwork. */
export function sanitizeSelections(
  layout: WallLayoutData,
  selections: Record<string, SlotSelection>,
  artworks: PosterArtworkData[],
) {
  const byId = new Map(artworks.map((artwork) => [artwork.id, artwork]));
  const byUrl = new Map(artworks.map((artwork) => [artwork.imageUrl, artwork]));
  const result: Record<string, SlotSelection> = {};
  for (const slot of layout.slots) {
    const selection = selections[slot.id];
    if (!selection?.imageUrl) continue;
    if (selection.isCustomUpload) {
      result[slot.id] = selection;
      continue;
    }
    const candidate = selection.artworkId ? byId.get(selection.artworkId) : undefined;
    const artwork =
      candidate?.imageUrl === selection.imageUrl ? candidate : byUrl.get(selection.imageUrl);
    if (artwork && isArtworkCompatibleWithSlot(artwork, slot, layout))
      result[slot.id] = {
        ...selection,
        artworkId: artwork.id,
        slotId: slot.id,
        physicalSize: slot.size,
      };
  }
  // A split is atomic: never keep panels that disagree about their source image.
  let sanitized = result;
  for (const group of layout.splitGroups) {
    const first = sanitized[group.slotIds[0]];
    if (
      !first ||
      group.slotIds.some((id) => !sanitized[id] || sanitized[id].imageUrl !== first.imageUrl)
    ) {
      const removedSlots = new Set(group.slotIds);
      sanitized = Object.fromEntries(
        Object.entries(sanitized).filter(([slotId]) => !removedSlots.has(slotId)),
      ) as Record<string, SlotSelection>;
    }
  }
  return sanitized;
}
