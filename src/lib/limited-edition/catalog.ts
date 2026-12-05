import { R2_PUBLIC_URL } from '@/lib/api';
import { editionState, type EditionState } from './shared';

export interface EditionRecord {
  slug: string;
  name: string;
  tagline: string;
  image: string;
  enabled: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  state: EditionState;
}

export function getFeaturedEdition(): EditionRecord | null {
  return {
    slug: 'founder-archive-01',
    name: 'Founder Archive Drop 01',
    tagline: 'Numbered 280 GSM Heavyweight French Terry Capsule · Strictly Limited Run',
    image: `${R2_PUBLIC_URL}/plain-mockups/Oversized-French-Terry-240GSM/Black/Plain_Oversized-French-Terry-240GSM_Black_01_Model-Front.jpg`,
    enabled: true,
    startsAt: null,
    endsAt: null,
    state: 'live',
  };
}

export function editionSummary(edition: EditionRecord) {
  return {
    slug: edition.slug,
    name: edition.name,
    tagline: edition.tagline,
    image: edition.image,
    state: edition.state || editionState(edition),
  };
}
