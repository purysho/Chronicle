import type {
  Check,
  ChronologyTaskConfig,
  HistoricalEvent,
  HistoricalYear,
  Id,
  OrderRelation,
  Pack,
  PrecedenceConstraint,
  TemporalExtent,
} from './types.ts';

/**
 * Historical year validation & internal coordinate conversion (§6.2).
 * No year zero: CE(y) = y, BCE(y) = 1 - y, so 1 BCE -> 0 and 1 CE -> 1 (adjacent).
 */
export function isValidHistoricalYear(hy: HistoricalYear): boolean {
  return (
    (hy.era === 'BCE' || hy.era === 'CE') &&
    Number.isInteger(hy.year) &&
    hy.year >= 1
  );
}

export function toOrderCoord(hy: HistoricalYear): number {
  if (!isValidHistoricalYear(hy)) {
    throw new Error(`Invalid historical year: ${hy.year} ${hy.era} (year must be integer >= 1; no year zero).`);
  }
  return hy.era === 'CE' ? hy.year : 1 - hy.year;
}

export function fromOrderCoord(coord: number): HistoricalYear {
  if (!Number.isInteger(coord)) {
    throw new Error(`Invalid order coordinate: ${coord}`);
  }
  return coord >= 1 ? { era: 'CE', year: coord } : { era: 'BCE', year: 1 - coord };
}

export function elapsedYears(a: HistoricalYear, b: HistoricalYear): number {
  return Math.abs(toOrderCoord(b) - toOrderCoord(a));
}

export function formatHistoricalYear(hy: HistoricalYear): string {
  return `${hy.year} ${hy.era}`;
}

export function formatTemporalExtent(extent: TemporalExtent): string {
  if (extent.kind === 'unknown') {
    return extent.note ? `Date unknown (${extent.note})` : 'Date unknown';
  }
  if (extent.label) return extent.label;
  const approxPrefix = extent.approximate ? 'c. ' : '';
  const start = toOrderCoord(extent.earliest);
  const end = toOrderCoord(extent.latest);
  if (start === end) {
    return `${approxPrefix}${formatHistoricalYear(extent.earliest)}`;
  }
  if (extent.earliest.era === extent.latest.era) {
    return `${approxPrefix}${extent.earliest.year}–${extent.latest.year} ${extent.latest.era}`;
  }
  return `${approxPrefix}${formatHistoricalYear(extent.earliest)}–${formatHistoricalYear(extent.latest)}`;
}

export function isValidTemporalExtent(extent: TemporalExtent): { valid: boolean; reason?: string } {
  if (extent.kind === 'unknown') return { valid: true };
  if (!isValidHistoricalYear(extent.earliest)) {
    return { valid: false, reason: `Earliest year invalid (no year zero): ${extent.earliest.year} ${extent.earliest.era}` };
  }
  if (!isValidHistoricalYear(extent.latest)) {
    return { valid: false, reason: `Latest year invalid (no year zero): ${extent.latest.year} ${extent.latest.era}` };
  }
  if (toOrderCoord(extent.earliest) > toOrderCoord(extent.latest)) {
    return { valid: false, reason: `Earliest date (${formatHistoricalYear(extent.earliest)}) is after latest date (${formatHistoricalYear(extent.latest)}).` };
  }
  return { valid: true };
}

/**
 * Interval relation semantics (§6.2):
 * For A=[a0,a1], B=[b0,b1]:
 * - a1 < b0 => definitely-before
 * - a0 > b1 => definitely-after
 * - a0 === a1 === b0 === b1 => same-year-point
 * - otherwise => may-overlap
 */
export function compareTemporalExtents(a: TemporalExtent, b: TemporalExtent): OrderRelation {
  if (a.kind === 'unknown' || b.kind === 'unknown') return 'unknown';
  const a0 = toOrderCoord(a.earliest);
  const a1 = toOrderCoord(a.latest);
  const b0 = toOrderCoord(b.earliest);
  const b1 = toOrderCoord(b.latest);

  if (a1 < b0) return 'definitely-before';
  if (a0 > b1) return 'definitely-after';
  if (a0 === a1 && b0 === b1 && a0 === b0) return 'same-year-point';
  return 'may-overlap';
}

export interface DagCheckResult {
  acyclic: boolean;
  topoOrder: Id[];
  cycleNodes: Id[];
}

/**
 * Kahn's algorithm O(V+E) for checking hard precedence DAG acyclicity (§6.2).
 */
export function checkPrecedenceDag(
  nodeIds: Id[],
  edges: { beforeId: Id; afterId: Id }[]
): DagCheckResult {
  const uniqueNodes = Array.from(new Set(nodeIds));
  const nodeSet = new Set(uniqueNodes);
  const inDegree = new Map<Id, number>();
  const adj = new Map<Id, Id[]>();

  for (const id of uniqueNodes) {
    inDegree.set(id, 0);
    adj.set(id, []);
  }

  for (const e of edges) {
    if (!nodeSet.has(e.beforeId) || !nodeSet.has(e.afterId)) continue;
    adj.get(e.beforeId)!.push(e.afterId);
    inDegree.set(e.afterId, (inDegree.get(e.afterId) ?? 0) + 1);
  }

  const queue: Id[] = [];
  for (const id of uniqueNodes) {
    if ((inDegree.get(id) ?? 0) === 0) queue.push(id);
  }

  const topoOrder: Id[] = [];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    topoOrder.push(curr);
    for (const nxt of adj.get(curr) ?? []) {
      const nextDeg = (inDegree.get(nxt) ?? 0) - 1;
      inDegree.set(nxt, nextDeg);
      if (nextDeg === 0) queue.push(nxt);
    }
  }

  if (topoOrder.length !== uniqueNodes.length) {
    const cycleNodes = uniqueNodes.filter((id) => (inDegree.get(id) ?? 0) > 0);
    return { acyclic: false, topoOrder: [], cycleNodes };
  }
  return { acyclic: true, topoOrder, cycleNodes: [] };
}

/**
 * Check a student's proposed ordering against all hard precedence constraints
 * and date intervals. Accepts ANY valid topological ordering (§6.2 / CH-F06).
 */
export function checkChronologyOrder(
  orderedEventIds: Id[],
  task: ChronologyTaskConfig,
  events: HistoricalEvent[],
  scope: string
): Check[] {
  const checks: Check[] = [];
  const eventMap = new Map(events.map((e) => [e.id, e]));

  // Verify completeness and uniqueness
  const expectedSet = new Set(task.eventIds);
  const actualSet = new Set(orderedEventIds);
  if (
    orderedEventIds.length !== task.eventIds.length ||
    actualSet.size !== expectedSet.size ||
    !task.eventIds.every((id) => actualSet.has(id))
  ) {
    checks.push({
      status: 'invalid-input',
      reasonCode: 'CHRONO_INCOMPLETE_ORDER',
      message: 'All listed events must appear exactly once before checking the order.',
      refs: [],
      scope,
    });
    return checks;
  }

  const pos = new Map<Id, number>();
  orderedEventIds.forEach((id, idx) => pos.set(id, idx));

  // Build explicit hard constraint pairs (task.requiredPrecedence + definite interval ordering)
  const seenPairs = new Set<string>();
  const hardConstraints: PrecedenceConstraint[] = [];

  for (const c of task.requiredPrecedence) {
    const key = `${c.beforeId}->${c.afterId}`;
    if (!seenPairs.has(key)) {
      seenPairs.add(key);
      hardConstraints.push(c);
    }
  }

  // Also check pairwise definite temporal separations
  for (let i = 0; i < task.eventIds.length; i++) {
    for (let j = i + 1; j < task.eventIds.length; j++) {
      const evA = eventMap.get(task.eventIds[i]);
      const evB = eventMap.get(task.eventIds[j]);
      if (!evA || !evB) continue;
      const rel = compareTemporalExtents(evA.extent, evB.extent);
      if (rel === 'definitely-before') {
        const key = `${evA.id}->${evB.id}`;
        if (!seenPairs.has(key)) {
          seenPairs.add(key);
          hardConstraints.push({
            beforeId: evA.id,
            afterId: evB.id,
            reason: `${evA.label} (${formatTemporalExtent(evA.extent)}) occurs completely before ${evB.label} (${formatTemporalExtent(evB.extent)}).`,
            refs: [...evA.evidenceRefs, ...evB.evidenceRefs].slice(0, 4),
          });
        }
      } else if (rel === 'definitely-after') {
        const key = `${evB.id}->${evA.id}`;
        if (!seenPairs.has(key)) {
          seenPairs.add(key);
          hardConstraints.push({
            beforeId: evB.id,
            afterId: evA.id,
            reason: `${evB.label} (${formatTemporalExtent(evB.extent)}) occurs completely before ${evA.label} (${formatTemporalExtent(evA.extent)}).`,
            refs: [...evB.evidenceRefs, ...evA.evidenceRefs].slice(0, 4),
          });
        }
      }
    }
  }

  let hasInversion = false;
  for (const constraint of hardConstraints) {
    const pBefore = pos.get(constraint.beforeId);
    const pAfter = pos.get(constraint.afterId);
    if (pBefore === undefined || pAfter === undefined) continue;
    if (pBefore > pAfter) {
      hasInversion = true;
      const evBefore = eventMap.get(constraint.beforeId);
      const evAfter = eventMap.get(constraint.afterId);
      const crossesEra =
        evBefore?.extent.kind === 'known' &&
        evAfter?.extent.kind === 'known' &&
        evBefore.extent.earliest.era !== evAfter.extent.earliest.era;

      checks.push({
        status: 'contradicted',
        reasonCode: crossesEra ? 'CHRONO_BCE_CE_INVERSION' : 'CHRONO_DISJOINT_INVERSION',
        message: `Order conflict: ${constraint.reason}`,
        refs: constraint.refs,
        scope,
        ruleRevision: '0.1.0-draft',
      });
    }
  }

  // Flag overlapping/same-year/unknown pairs as non-penalised notes
  for (const note of task.overlapNotes) {
    checks.push({
      status: note.relation === 'unknown' ? 'insufficient' : 'ambiguous',
      reasonCode:
        note.relation === 'unknown'
          ? 'CHRONO_UNKNOWN_ORDER'
          : note.relation === 'same-year-point'
            ? 'CHRONO_SAME_YEAR_TIE'
            : 'CHRONO_OVERLAP_ACCEPTED',
      message: note.explanation,
      refs: [],
      scope,
    });
  }

  if (!hasInversion) {
    checks.unshift({
      status: 'supported',
      reasonCode: 'CHRONO_VALID_TOPOLOGICAL_ORDER',
      message:
        task.overlapNotes.length > 0
          ? 'This sequence satisfies every definite date constraint. Alternative orderings of overlapping or uncertain items are also accepted.'
          : 'This sequence satisfies every definite date constraint in the task scope.',
      refs: hardConstraints.flatMap((c) => c.refs).slice(0, 4),
      scope,
      ruleRevision: '0.1.0-draft',
    });
  }

  return checks;
}

export function sortEventsForDisplay(events: HistoricalEvent[]): HistoricalEvent[] {
  return [...events].sort((a, b) => {
    if (a.extent.kind === 'unknown' && b.extent.kind === 'unknown') {
      return a.id.localeCompare(b.id);
    }
    if (a.extent.kind === 'unknown') return 1;
    if (b.extent.kind === 'unknown') return -1;
    const diff = toOrderCoord(a.extent.earliest) - toOrderCoord(b.extent.earliest);
    if (diff !== 0) return diff;
    const endDiff = toOrderCoord(a.extent.latest) - toOrderCoord(b.extent.latest);
    if (endDiff !== 0) return endDiff;
    return a.id.localeCompare(b.id);
  });
}

export function getPackEventMap(pack: Pack): Map<Id, HistoricalEvent> {
  return new Map(pack.events.map((e) => [e.id, e]));
}
