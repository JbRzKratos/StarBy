import type { DesignPlacementTarget, DesignScalePreset } from './types';

export interface ParsedPlacementResult {
  placement: DesignPlacementTarget;
  scale: DesignScalePreset;
  matchedKeywords: string[];
  description: string;
}

export function parseNaturalLanguagePlacement(text: string): ParsedPlacementResult {
  const clean = text.toLowerCase().trim();
  const matchedKeywords: string[] = [];

  let placement: DesignPlacementTarget = 'front-center';
  let scale: DesignScalePreset | null = null;

  if (/\b(small|tiny|mini|compact|pocket size|subtle|minimal|micro)\b/.test(clean)) {
    scale = 'compact';
    matchedKeywords.push('compact size');
  } else if (/\b(oversized|huge|giant|big|large|bold|massive|statement|full)\b/.test(clean)) {
    scale = 'oversized';
    matchedKeywords.push('oversized scale');
  } else if (/\b(standard|medium|regular|normal|balanced)\b/.test(clean)) {
    scale = 'standard';
    matchedKeywords.push('standard scale');
  }

  if (/\b(right chest|right pocket|right breast|right front|wearer right|chest right)\b/.test(clean)) {
    placement = 'right-chest';
    matchedKeywords.push('right chest');
  } else if (/\b(left chest|left pocket|pocket|left breast|left front|left side chest|wearer left|chest left|heart side|heart)\b/.test(clean)) {
    placement = 'left-chest';
    matchedKeywords.push('left chest');
  } else if (/\b(back collar|collar back|nape|back of neck|neckline|upper back|top back|yoke|collar|neck)\b/.test(clean)) {
    placement = 'back-collar';
    matchedKeywords.push('back collar');
  } else if (/\b(full back|all over back|giant back|huge back|big back|large back|entire back|back print big|oversized back)\b/.test(clean)) {
    placement = 'full-back';
    matchedKeywords.push('full back');
  } else if (/\b(back center|center back|middle back|rear center|back middle|behind|rear|back)\b/.test(clean)) {
    placement = 'back-center';
    matchedKeywords.push('back center');
  } else if (/\b(full front|all over front|giant front|huge front|big front|large front|entire front|front print big|oversized front)\b/.test(clean)) {
    placement = 'full-front';
    matchedKeywords.push('full front');
  } else if (/\b(left sleeve|left arm|left shoulder)\b/.test(clean)) {
    placement = 'left-sleeve';
    matchedKeywords.push('left sleeve');
  } else if (/\b(right sleeve|right arm|right shoulder)\b/.test(clean)) {
    placement = 'right-sleeve';
    matchedKeywords.push('right sleeve');
  } else if (/\b(sleeve|arm|shoulder)\b/.test(clean)) {
    placement = 'left-sleeve';
    matchedKeywords.push('sleeve');
  } else if (/\b(bottom hem|lower hem|bottom waist|bottom|hem|waist|lower front|lower)\b/.test(clean)) {
    placement = 'bottom-hem';
    matchedKeywords.push('bottom hem');
  } else if (/\b(center|front center|middle of chest|middle front|chest|front middle|front)\b/.test(clean)) {
    placement = 'front-center';
    matchedKeywords.push('front center');
  }

  if (!scale) {
    if (placement === 'left-chest' || placement === 'right-chest' || placement === 'back-collar') {
      scale = 'compact';
    } else if (placement === 'full-front' || placement === 'full-back') {
      scale = 'oversized';
    } else {
      scale = 'standard';
    }
  }

  const labelMap: Record<DesignPlacementTarget, string> = {
    'left-chest': 'Left Chest (Pocket)',
    'right-chest': 'Right Chest',
    'front-center': 'Front Center',
    'full-front': 'Full Front Graphic',
    'back-collar': 'Back Collar (Nape)',
    'back-center': 'Back Center',
    'full-back': 'Full Back Graphic',
    'left-sleeve': 'Left Sleeve',
    'right-sleeve': 'Right Sleeve',
    'bottom-hem': 'Bottom Hem',
    front: 'Front Center',
    back: 'Back Center',
    sleeve: 'Left Sleeve',
  };

  const scaleMap: Record<DesignScalePreset, string> = {
    compact: 'Compact (~65%)',
    standard: 'Standard (100%)',
    oversized: 'Oversized (~135%)',
  };

  return {
    placement,
    scale,
    matchedKeywords,
    description: `${labelMap[placement]} • ${scaleMap[scale]}`,
  };
}
