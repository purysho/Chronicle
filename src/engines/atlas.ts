import { compareTemporalExtents, formatTemporalExtent } from '../core/temporal.ts';
import type {
  Check,
  EdgeKind,
  HistoricalEvent,
  RelationTaskConfig,
  StudentEdge,
} from '../core/types.ts';

export const EDGE_KIND_LABELS: Record<EdgeKind, string> = {
  precedes: 'Precedes (earlier than)',
  'contributes-to': 'Contributes to',
  enables: 'Enables / makes possible',
  constrains: 'Constrains / limits',
  'consequence-of': 'Consequence of',
  'co-occurs-with': 'Co-occurs / overlaps with',
  'contrasts-with': 'Contrasts with',
  'located-at': 'Located at',
  'affiliated-with': 'Affiliated with',
};

const ENTAILS_PRIOR_CAUSE = new Set<EdgeKind>(['precedes', 'contributes-to', 'enables']);

/**
 * Atlas relationship & causation checking (§6.3).
 * - Checks endpoint validity, duplicates, hard temporal incompatibility.
 * - Accepts reviewed alternatives.
 * - Explicitly flags unencoded claims as `teacher-review`, NEVER falsely rejects them.
 */
export function evaluateRelationTask(
  edges: StudentEdge[],
  task: RelationTaskConfig,
  events: HistoricalEvent[]
): Check[] {
  const checks: Check[] = [];
  const validNodeSet = new Set(task.nodeIds);
  const eventMap = new Map(events.map((e) => [e.id, e]));
  const seenKeys = new Set<string>();

  if (edges.length === 0) {
    return [
      {
        status: 'insufficient',
        reasonCode: 'ATLAS_NO_EDGES',
        message: 'Add at least one relationship linking two nodes to check within the task scope.',
        refs: [],
        scope: task.scope,
      },
    ];
  }

  for (const edge of edges) {
    if (!validNodeSet.has(edge.fromId) || !validNodeSet.has(edge.toId)) {
      checks.push({
        status: 'invalid-input',
        reasonCode: 'ATLAS_INVALID_ENDPOINT',
        message: `Relationship references an unknown node (${edge.fromId} → ${edge.toId}).`,
        refs: edge.evidenceRefs,
        scope: task.scope,
      });
      continue;
    }

    if (edge.fromId === edge.toId) {
      checks.push({
        status: 'invalid-input',
        reasonCode: 'ATLAS_SELF_LOOP',
        message: 'A relationship must connect two different nodes.',
        refs: edge.evidenceRefs,
        scope: task.scope,
      });
      continue;
    }

    const dupKey = `${edge.fromId}|${edge.kind}|${edge.toId}`;
    if (seenKeys.has(dupKey)) {
      checks.push({
        status: 'invalid-input',
        reasonCode: 'ATLAS_DUPLICATE_EDGE',
        message: `Duplicate relationship ignored: ${edge.fromId} [${edge.kind}] ${edge.toId}.`,
        refs: edge.evidenceRefs,
        scope: task.scope,
      });
      continue;
    }
    seenKeys.add(dupKey);

    // 1. Check hard temporal incompatibility (only when both endpoints are events with known extents)
    const fromEv = eventMap.get(edge.fromId);
    const toEv = eventMap.get(edge.toId);
    if (fromEv && toEv && ENTAILS_PRIOR_CAUSE.has(edge.kind)) {
      const tempRel = compareTemporalExtents(fromEv.extent, toEv.extent);
      if (tempRel === 'definitely-after') {
        checks.push({
          status: 'contradicted',
          reasonCode: 'EDGE_CAUSE_DEFINITELY_AFTER_EFFECT',
          message: `Temporal conflict: "${fromEv.label}" (${formatTemporalExtent(fromEv.extent)}) occurs completely after "${toEv.label}" (${formatTemporalExtent(toEv.extent)}), so it cannot be a strict prior cause or precede it.`,
          refs: [...fromEv.evidenceRefs, ...toEv.evidenceRefs].slice(0, 4),
          scope: task.scope,
          ruleRevision: '0.1.0-draft',
        });
        continue;
      }
      if (tempRel === 'may-overlap' || tempRel === 'same-year-point') {
        // Never reject overlapping events on dates alone! Continue to reviewed key.
        checks.push({
          status: 'ambiguous',
          reasonCode: 'EDGE_TEMPORAL_OVERLAP_CAUTION',
          message: `"${fromEv.label}" and "${toEv.label}" overlap or share a year — dates alone cannot prove strict precedence. Check supporting evidence.`,
          refs: edge.evidenceRefs,
          scope: task.scope,
        });
      }
    }

    // 2. Check explicitly disallowed scoped edges
    const disallowed = task.disallowedEdges.find(
      (d) => d.fromId === edge.fromId && d.toId === edge.toId && d.kind === edge.kind
    );
    if (disallowed) {
      checks.push({
        status: 'contradicted',
        reasonCode: disallowed.reasonCode,
        message: disallowed.reason,
        refs: disallowed.refs,
        scope: task.scope,
        ruleRevision: '0.1.0-draft',
      });
      continue;
    }

    // 3. Check reviewed accepted edges
    const accepted = task.acceptedEdges.find(
      (a) => a.fromId === edge.fromId && a.toId === edge.toId && a.kind === edge.kind
    );
    if (accepted) {
      const hasEvidence = edge.evidenceRefs.length > 0;
      checks.push({
        status: hasEvidence ? 'supported' : 'ambiguous',
        reasonCode: hasEvidence ? 'ATLAS_SUPPORTED_RELATION' : 'ATLAS_MISSING_EVIDENCE_REF',
        message: hasEvidence
          ? `Supported within task scope: ${accepted.rationale}`
          : `This relationship is defensible (${accepted.rationale}), but attach a source fragment from Lens to document your evidence.`,
        refs: accepted.refs,
        scope: task.scope,
        ruleRevision: '0.1.0-draft',
      });
      continue;
    }

    // 4. Anti-inference: unencoded plausible relationship goes to human teacher review!
    checks.push({
      status: 'teacher-review',
      reasonCode: 'ATLAS_UNENCODED_CLAIM_TEACHER_REVIEW',
      message: `Not pre-encoded in this task's reviewed key. Unencoded claims are NOT marked wrong — saved for teacher review.`,
      refs: edge.evidenceRefs,
      scope: task.scope,
    });
  }

  return checks;
}
