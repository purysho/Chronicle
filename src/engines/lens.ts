import type {
  Check,
  EvidenceLensTaskConfig,
  Id,
  OriginRelation,
  SourceFragment,
  SourceRecord,
} from '../core/types.ts';

/**
 * Lens provenance & origin-family corroboration engine (§6.4).
 * Two derivatives from the same origin family do NOT count as independent corroboration.
 */
export function compareSourceOrigins(sourceA: SourceRecord, sourceB: SourceRecord): OriginRelation {
  if (sourceA.id === sourceB.id) {
    return 'same-source';
  }
  if (
    sourceA.derivedFromSourceId === sourceB.id ||
    sourceB.derivedFromSourceId === sourceA.id
  ) {
    return 'derivative-pair';
  }
  if (
    sourceA.originFamilyId &&
    sourceB.originFamilyId &&
    sourceA.originFamilyId === sourceB.originFamilyId
  ) {
    return 'shared-origin-family';
  }
  if (
    sourceA.originFamilyId.startsWith('unknown') ||
    sourceB.originFamilyId.startsWith('unknown')
  ) {
    return 'unknown-dependence';
  }
  return 'distinct-documented-origin';
}

export function formatOriginRelationLabel(rel: OriginRelation): string {
  switch (rel) {
    case 'same-source':
      return 'Same source record (not independent)';
    case 'derivative-pair':
      return 'Derivative copy / summary of the other source (not independent)';
    case 'shared-origin-family':
      return 'Shared origin family (not independent corroboration)';
    case 'distinct-documented-origin':
      return 'Distinct documented origin (note: still check common accounts)';
    case 'unknown-dependence':
      return 'Unknown origin relationship (do not assume independence)';
  }
}

export function countUniqueOriginFamilies(
  fragmentIds: Id[],
  sources: SourceRecord[]
): { uniqueFamilies: number; totalFragments: number; sharedWarning: boolean } {
  const fragToSource = new Map<Id, SourceRecord>();
  for (const s of sources) {
    for (const f of s.fragments) {
      fragToSource.set(f.id, s);
    }
  }
  const families = new Set<Id>();
  let total = 0;
  for (const fid of fragmentIds) {
    const src = fragToSource.get(fid);
    if (!src) continue;
    total++;
    families.add(src.originFamilyId);
  }
  return {
    uniqueFamilies: families.size,
    totalFragments: total,
    sharedWarning: total > families.size,
  };
}

export function findFragment(
  sources: SourceRecord[],
  fragmentId: Id
): { source: SourceRecord; fragment: SourceFragment } | null {
  for (const s of sources) {
    const f = s.fragments.find((frag) => frag.id === fragmentId);
    if (f) return { source: s, fragment: f };
  }
  return null;
}

export function evaluateEvidenceLensTask(
  selections: Record<Id, Id[]>,
  originJudgements: Record<Id, OriginRelation | ''>,
  task: EvidenceLensTaskConfig,
  sources: SourceRecord[]
): Check[] {
  const checks: Check[] = [];
  const sourceMap = new Map(sources.map((s) => [s.id, s]));

  for (const sq of task.subQuestions) {
    const chosen = selections[sq.id] ?? [];
    if (chosen.length === 0) {
      checks.push({
        status: 'insufficient',
        reasonCode: 'LENS_NO_FRAGMENT_SELECTED',
        message: `"${sq.prompt}" — select at least one evidence fragment from the Evidence Desk.`,
        refs: [],
        scope: sq.scope,
      });
      continue;
    }

    const acceptedSet = new Set(sq.acceptedFragmentIds);
    const hitAccepted = chosen.filter((id) => acceptedSet.has(id));
    const irrelevant = chosen.filter((id) => !acceptedSet.has(id));

    if (hitAccepted.length > 0 && irrelevant.length === 0) {
      checks.push({
        status: 'supported',
        reasonCode: 'LENS_FRAGMENT_SUPPORTED',
        message: `"${sq.prompt}" — selected evidence is directly relevant within the question scope.`,
        refs: [],
        scope: sq.scope,
        ruleRevision: '0.1.0-draft',
      });
    } else if (irrelevant.length > 0) {
      const reasons = irrelevant
        .map((id) => sq.distractorRationales[id])
        .filter(Boolean)
        .join(' ');
      checks.push({
        status: hitAccepted.length > 0 ? 'ambiguous' : 'contradicted',
        reasonCode: 'LENS_FRAGMENT_OUT_OF_SCOPE',
        message:
          reasons ||
          `"${sq.prompt}" — one or more selected fragments do not establish this specific scoped claim.`,
        refs: [],
        scope: sq.scope,
        ruleRevision: '0.1.0-draft',
      });
    }

    // Corroboration origin check if applicable
    if (sq.corroborationPair) {
      const srcA = sourceMap.get(sq.corroborationPair.sourceA);
      const srcB = sourceMap.get(sq.corroborationPair.sourceB);
      const judgement = originJudgements[sq.id] ?? '';
      if (!judgement) {
        checks.push({
          status: 'insufficient',
          reasonCode: 'LENS_ORIGIN_MISSING',
          message: `Compare the origin family of "${srcA?.title ?? sq.corroborationPair.sourceA}" and "${srcB?.title ?? sq.corroborationPair.sourceB}".`,
          refs: [],
          scope: sq.scope,
        });
      } else if (srcA && srcB) {
        const actual = compareSourceOrigins(srcA, srcB);
        if (judgement === actual) {
          checks.push({
            status: 'supported',
            reasonCode: 'LENS_ORIGIN_IDENTIFIED',
            message: `Corroboration check: ${sq.corroborationPair.note}`,
            refs: [],
            scope: sq.scope,
            ruleRevision: '0.1.0-draft',
          });
        } else {
          checks.push({
            status: 'contradicted',
            reasonCode:
              actual === 'derivative-pair' || actual === 'shared-origin-family'
                ? 'LENS_DERIVATIVE_COUNTED_INDEPENDENT'
                : 'LENS_ORIGIN_MISMATCH',
            message: `These two records are classified as "${formatOriginRelationLabel(actual)}". ${sq.corroborationPair.note}`,
            refs: [],
            scope: sq.scope,
            ruleRevision: '0.1.0-draft',
          });
        }
      }
    }
  }

  return checks;
}
