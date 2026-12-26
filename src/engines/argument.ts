import { countUniqueOriginFamilies } from './lens.ts';
import type {
  ArgumentTaskConfig,
  Check,
  SourceRecord,
  StudentArgumentDraft,
} from '../core/types.ts';

/**
 * Argument structure engine (§8.5).
 * Checks structural completeness, evidence links, origin-family independence,
 * and presence of reasoning/counterpoint ONLY.
 * NEVER grades essay prose or computes an automated historical mark!
 */
export function evaluateArgumentStructure(
  draft: StudentArgumentDraft,
  task: ArgumentTaskConfig,
  sources: SourceRecord[]
): Check[] {
  const checks: Check[] = [];
  const validFragIds = new Set<string>();
  for (const s of sources) {
    for (const f of s.fragments) validFragIds.add(f.id);
  }

  // 1. Claim presence
  if (draft.claim.trim().length < 12) {
    checks.push({
      status: 'insufficient',
      reasonCode: 'ARG_MISSING_CLAIM',
      message: 'State a clear claim responding directly to the enquiry question.',
      refs: [],
      scope: 'structural-only',
    });
  } else {
    checks.push({
      status: 'structural-only',
      reasonCode: 'ARG_CLAIM_PRESENT',
      message: 'Claim present. Open prose quality and historical persuasiveness are reviewed by your teacher, not auto-marked.',
      refs: [],
      scope: 'structural-only',
    });
  }

  // 2. Evidence links & orphan check
  const invalidEv = draft.evidenceItems.filter((ev) => !validFragIds.has(ev.fragmentId));
  const validEv = draft.evidenceItems.filter((ev) => validFragIds.has(ev.fragmentId));
  const orphanEv = validEv.filter((ev) => ev.note.trim().length < 5);

  if (invalidEv.length > 0) {
    checks.push({
      status: 'invalid-input',
      reasonCode: 'ARG_DANGLING_FRAGMENT',
      message: `${invalidEv.length} linked fragment ID(s) do not exist in the frozen assignment pack.`,
      refs: [],
      scope: 'structural-only',
    });
  }

  if (validEv.length < task.requiredMinEvidence) {
    checks.push({
      status: 'insufficient',
      reasonCode: 'ARG_TOO_FEW_EVIDENCE_ITEMS',
      message: `Link at least ${task.requiredMinEvidence} source fragments from the Evidence Desk (currently ${validEv.length}).`,
      refs: [],
      scope: 'structural-only',
    });
  } else {
    const familyStats = countUniqueOriginFamilies(
      validEv.map((e) => e.fragmentId),
      sources
    );
    checks.push({
      status: familyStats.sharedWarning ? 'ambiguous' : 'structural-only',
      reasonCode: familyStats.sharedWarning
        ? 'ARG_SHARED_ORIGIN_NOTICE'
        : 'ARG_EVIDENCE_COUNT_MET',
      message: familyStats.sharedWarning
        ? `${validEv.length} fragments linked across ${familyStats.uniqueFamilies} origin family(ies). Note: items sharing an origin family are not independent corroboration.`
        : `${validEv.length} fragments linked across ${familyStats.uniqueFamilies} distinct documented origin family(ies).`,
      refs: [],
      scope: 'structural-only',
    });
  }

  if (orphanEv.length > 0) {
    checks.push({
      status: 'ambiguous',
      reasonCode: 'ARG_ORPHAN_EVIDENCE',
      message: `${orphanEv.length} evidence item(s) lack a note explaining how the fragment relates to your claim.`,
      refs: [],
      scope: 'structural-only',
    });
  }

  // 3. Reasoning field
  if (task.requireReasoning && draft.reasoning.trim().length < 15) {
    checks.push({
      status: 'insufficient',
      reasonCode: 'ARG_MISSING_REASONING',
      message: 'Explain how your selected evidence supports or limits your claim (reasoning link missing).',
      refs: [],
      scope: 'structural-only',
    });
  }

  // 4. Counterargument / qualification
  if (task.requireCounterpoint && draft.counterpoint.trim().length < 12) {
    checks.push({
      status: 'insufficient',
      reasonCode: 'ARG_MISSING_COUNTERPOINT',
      message: 'Address an alternative interpretation, limitation, or counterevidence before finalising.',
      refs: [],
      scope: 'structural-only',
    });
  }

  // 5. Explicit human-review routing
  checks.push({
    status: 'teacher-review',
    reasonCode: 'ARG_ROUTED_TO_TEACHER',
    message: 'Historical arguments are never automatically graded. Export your response bundle for human rubric review.',
    refs: [],
    scope: 'teacher-review',
  });

  return checks;
}
