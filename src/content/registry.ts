import { computePackHash } from './compiler.ts';
import { PACK_P001_SUFFRAGE } from './packs/ch-p001-suffrage.ts';
import { PACK_P002_US_CONSTITUTION } from './packs/ch-p002-us-constitution.ts';
import type { Pack } from '../core/types.ts';

function withHash(pack: Pack): Pack {
  return {
    ...pack,
    packHash: computePackHash(pack),
  };
}

export const OFFICIAL_PREVIEW_PACKS: Pack[] = [
  withHash(PACK_P001_SUFFRAGE),
  withHash(PACK_P002_US_CONSTITUTION),
];

export const ALL_SKILL_LABELS: Record<string, string> = {
  chronology: 'Chronology',
  'continuity-change': 'Continuity & change',
  causation: 'Causation',
  context: 'Context & place',
  sourcing: 'Sourcing',
  corroboration: 'Corroboration',
  comparison: 'Comparison',
  argument: 'Argument',
};

export const REVIEW_STATE_LABELS: Record<Pack['reviewState'], string> = {
  draft: 'Private draft (unreviewed)',
  'technical-preview': 'Technical preview (draft)',
  reviewed: 'Reviewed',
  revoked: 'Revoked / withdrawn',
};
