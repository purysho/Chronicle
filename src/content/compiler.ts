import { hashCanonicalSync } from '../core/hash.ts';
import {
  CHRONICLE_LIMITS,
  COMPILER_VERSION,
  hasDangerousKey,
  isValidId,
} from '../core/limits.ts';
import {
  checkPrecedenceDag,
  isValidTemporalExtent,
} from '../core/temporal.ts';
import type {
  AssignmentOptions,
  FrozenAssignment,
  Id,
  Pack,
  Result,
  ValidationIssue,
} from '../core/types.ts';

/**
 * Independent Pack Validator (§5.1 / CH-F04 / CH-F30).
 * Checks schema, dangerous keys, limits, IDs, temporal validity, DAG acyclicity,
 * reference integrity, and rights status (fails closed for official/reviewed packs).
 */
export function validatePack(input: unknown): Result<Pack, ValidationIssue[]> {
  const issues: ValidationIssue[] = [];

  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return {
      ok: false,
      error: [
        { severity: 'error', code: 'PACK_NOT_OBJECT', path: '$', message: 'Pack must be a JSON object.' },
      ],
    };
  }

  if (hasDangerousKey(input)) {
    return {
      ok: false,
      error: [
        { severity: 'error', code: 'PACK_DANGEROUS_KEY', path: '$', message: 'Pack contains forbidden prototype keys.' },
      ],
    };
  }

  const p = input as Partial<Pack>;

  if (p.kind !== 'chronicle.pack') {
    issues.push({ severity: 'error', code: 'PACK_WRONG_KIND', path: 'kind', message: 'Expected kind "chronicle.pack".' });
  }
  if (p.schemaVersion !== 1) {
    issues.push({ severity: 'error', code: 'PACK_UNSUPPORTED_SCHEMA', path: 'schemaVersion', message: 'Only schemaVersion 1 is supported.' });
  }
  if (!p.id || !isValidId(p.id)) {
    issues.push({ severity: 'error', code: 'PACK_INVALID_ID', path: 'id', message: 'Pack ID is missing or contains unsafe characters.' });
  }
  if (!p.title || typeof p.title !== 'string') {
    issues.push({ severity: 'error', code: 'PACK_MISSING_TITLE', path: 'title', message: 'Pack title is required.' });
  }

  const events = Array.isArray(p.events) ? p.events : [];
  const entities = Array.isArray(p.entities) ? p.entities : [];
  const places = Array.isArray(p.places) ? p.places : [];
  const sources = Array.isArray(p.sources) ? p.sources : [];
  const claims = Array.isArray(p.claims) ? p.claims : [];
  const relationships = Array.isArray(p.relationships) ? p.relationships : [];
  const enquiries = Array.isArray(p.enquiries) ? p.enquiries : [];
  const activities = Array.isArray(p.activities) ? p.activities : [];

  // Declared limits (CH-N05)
  if (events.length > CHRONICLE_LIMITS.maxEvents) {
    issues.push({ severity: 'error', code: 'LIMIT_EVENTS', path: 'events', message: `Event count exceeds limit (${CHRONICLE_LIMITS.maxEvents}).` });
  }
  if (entities.length > CHRONICLE_LIMITS.maxEntities) {
    issues.push({ severity: 'error', code: 'LIMIT_ENTITIES', path: 'entities', message: `Entity count exceeds limit (${CHRONICLE_LIMITS.maxEntities}).` });
  }
  if (places.length > CHRONICLE_LIMITS.maxPlaces) {
    issues.push({ severity: 'error', code: 'LIMIT_PLACES', path: 'places', message: `Place count exceeds limit (${CHRONICLE_LIMITS.maxPlaces}).` });
  }
  if (sources.length > CHRONICLE_LIMITS.maxSources) {
    issues.push({ severity: 'error', code: 'LIMIT_SOURCES', path: 'sources', message: `Source count exceeds limit (${CHRONICLE_LIMITS.maxSources}).` });
  }
  if (relationships.length > CHRONICLE_LIMITS.maxEdges) {
    issues.push({ severity: 'error', code: 'LIMIT_EDGES', path: 'relationships', message: `Relationship count exceeds limit (${CHRONICLE_LIMITS.maxEdges}).` });
  }
  if (enquiries.length > CHRONICLE_LIMITS.maxEnquiries) {
    issues.push({ severity: 'error', code: 'LIMIT_ENQUIRIES', path: 'enquiries', message: `Enquiry count exceeds limit (${CHRONICLE_LIMITS.maxEnquiries}).` });
  }

  // Build ID lookup sets
  const sourceIds = new Set<Id>();
  const fragmentIds = new Set<Id>();
  for (const s of sources) {
    if (!isValidId(s.id)) {
      issues.push({ severity: 'error', code: 'INVALID_SOURCE_ID', path: `sources.${s.id}`, message: `Invalid source ID: ${s.id}` });
    }
    sourceIds.add(s.id);

    const ceCheck = isValidTemporalExtent(s.creationExtent);
    if (!ceCheck.valid) {
      issues.push({ severity: 'error', code: 'INVALID_SOURCE_CREATION_DATE', path: `sources.${s.id}.creationExtent`, message: ceCheck.reason ?? 'Invalid creation date.' });
    }
    const seCheck = isValidTemporalExtent(s.subjectExtent);
    if (!seCheck.valid) {
      issues.push({ severity: 'error', code: 'INVALID_SOURCE_SUBJECT_DATE', path: `sources.${s.id}.subjectExtent`, message: seCheck.reason ?? 'Invalid subject date.' });
    }

    // Fail closed on unresolved reproduction rights for official/reviewed packs
    if (
      p.reviewState === 'reviewed' &&
      s.rightsStatus === 'unresolved-for-reproduction'
    ) {
      issues.push({
        severity: 'error',
        code: 'RIGHTS_UNRESOLVED',
        path: `sources.${s.id}.rightsStatus`,
        message: `Reviewed pack cannot include source "${s.id}" with unresolved reproduction rights.`,
      });
    } else if (s.rightsStatus === 'unresolved-for-reproduction') {
      issues.push({
        severity: 'warning',
        code: 'RIGHTS_UNRESOLVED_DRAFT',
        path: `sources.${s.id}.rightsStatus`,
        message: `Source "${s.id}" has unresolved reproduction rights (blocked from official release).`,
      });
    }

    for (const f of s.fragments ?? []) {
      if (!isValidId(f.id)) {
        issues.push({ severity: 'error', code: 'INVALID_FRAGMENT_ID', path: `sources.${s.id}.fragments.${f.id}`, message: `Invalid fragment ID: ${f.id}` });
      }
      if (f.text.length > CHRONICLE_LIMITS.maxTextChars) {
        issues.push({ severity: 'error', code: 'LIMIT_TEXT_LENGTH', path: `sources.${s.id}.fragments.${f.id}`, message: `Fragment exceeds ${CHRONICLE_LIMITS.maxTextChars} chars.` });
      }
      fragmentIds.add(f.id);
    }
  }

  if (fragmentIds.size > CHRONICLE_LIMITS.maxFragments) {
    issues.push({ severity: 'error', code: 'LIMIT_FRAGMENTS', path: 'sources', message: `Fragment count exceeds limit (${CHRONICLE_LIMITS.maxFragments}).` });
  }

  // Validate claims and their evidence references
  for (const claim of claims) {
    if (!isValidId(claim.id)) {
      issues.push({ severity: 'error', code: 'INVALID_CLAIM_ID', path: `claims.${claim.id}`, message: `Invalid claim ID: ${claim.id}` });
    }
    for (const ref of claim.evidenceRefs ?? []) {
      if (!fragmentIds.has(ref.fragmentId)) {
        issues.push({ severity: 'error', code: 'DANGLING_FRAGMENT_REF', path: `claims.${claim.id}.evidenceRefs`, message: `Claim "${claim.id}" references missing fragment "${ref.fragmentId}".` });
      }
    }
  }

  const eventIds = new Set<Id>();
  for (const ev of events) {
    if (!isValidId(ev.id)) {
      issues.push({ severity: 'error', code: 'INVALID_EVENT_ID', path: `events.${ev.id}`, message: `Invalid event ID: ${ev.id}` });
    }
    eventIds.add(ev.id);
    const tCheck = isValidTemporalExtent(ev.extent);
    if (!tCheck.valid) {
      issues.push({ severity: 'error', code: 'INVALID_EVENT_EXTENT', path: `events.${ev.id}.extent`, message: tCheck.reason ?? 'Invalid date extent.' });
    }
    for (const ref of ev.evidenceRefs ?? []) {
      if (!fragmentIds.has(ref.fragmentId)) {
        issues.push({ severity: 'error', code: 'DANGLING_FRAGMENT_REF', path: `events.${ev.id}.evidenceRefs`, message: `Event "${ev.id}" references missing fragment "${ref.fragmentId}".` });
      }
    }
  }

  const entityIds = new Set(entities.map((e) => e.id));
  const activityIds = new Set(activities.map((a) => a.id));

  for (const act of activities) {
    if (act.config.kind === 'chronology-order') {
      const dag = checkPrecedenceDag(
        act.config.eventIds,
        act.config.requiredPrecedence.map((c) => ({ beforeId: c.beforeId, afterId: c.afterId }))
      );
      if (!dag.acyclic) {
        issues.push({
          severity: 'error',
          code: 'CHRONOLOGY_CYCLE',
          path: `activities.${act.id}.config.requiredPrecedence`,
          message: `Hard precedence cycle detected involving: ${dag.cycleNodes.join(', ')}`,
        });
      }
      for (const eid of act.config.eventIds) {
        if (!eventIds.has(eid)) {
          issues.push({ severity: 'error', code: 'DANGLING_EVENT_REF', path: `activities.${act.id}`, message: `Chronology task references unknown event "${eid}".` });
        }
      }
    }
    if (act.config.kind === 'relation-graph') {
      for (const nid of act.config.nodeIds) {
        if (!eventIds.has(nid) && !entityIds.has(nid)) {
          issues.push({ severity: 'error', code: 'DANGLING_NODE_REF', path: `activities.${act.id}`, message: `Relation task references unknown node "${nid}".` });
        }
      }
    }
    if (act.config.kind === 'evidence-lens') {
      for (const sid of act.config.sourceIds) {
        if (!sourceIds.has(sid)) {
          issues.push({ severity: 'error', code: 'DANGLING_SOURCE_REF', path: `activities.${act.id}`, message: `Lens task references unknown source "${sid}".` });
        }
      }
    }
  }

  for (const enq of enquiries) {
    if (enq.activityIds.length > CHRONICLE_LIMITS.maxActivitiesPerEnquiry) {
      issues.push({ severity: 'error', code: 'LIMIT_ACTIVITIES', path: `enquiries.${enq.id}`, message: `Enquiry exceeds ${CHRONICLE_LIMITS.maxActivitiesPerEnquiry} activities.` });
    }
    for (const aid of enq.activityIds) {
      if (!activityIds.has(aid)) {
        issues.push({ severity: 'error', code: 'DANGLING_ACTIVITY_REF', path: `enquiries.${enq.id}.activityIds`, message: `Enquiry "${enq.id}" references missing activity "${aid}".` });
      }
    }
    for (const sid of enq.sourceIds) {
      if (!sourceIds.has(sid)) {
        issues.push({ severity: 'error', code: 'DANGLING_ENQUIRY_SOURCE', path: `enquiries.${enq.id}.sourceIds`, message: `Enquiry "${enq.id}" references missing source "${sid}".` });
      }
    }
  }

  const hasErrors = issues.some((i) => i.severity === 'error');
  if (hasErrors) {
    return { ok: false, error: issues };
  }

  const validated = p as Pack;
  return { ok: true, value: validated };
}

export function computePackHash(pack: Pack): string {
  const { packHash: _omit, ...rest } = pack;
  return hashCanonicalSync(rest);
}

/**
 * Compile a teacher's selected enquiry & scaffold options into an immutable FrozenAssignment (§5.2 / CH-F18).
 * Fails closed if the pack or selected activities are invalid.
 */
export function compileAssignment(
  pack: Pack,
  options: AssignmentOptions
): Result<FrozenAssignment, ValidationIssue[]> {
  const packCheck = validatePack(pack);
  if (!packCheck.ok) {
    return packCheck;
  }

  const enquiry = pack.enquiries.find((e) => e.id === options.enquiryId);
  if (!enquiry) {
    return {
      ok: false,
      error: [
        { severity: 'error', code: 'ENQUIRY_NOT_FOUND', path: 'options.enquiryId', message: `Enquiry "${options.enquiryId}" not found in pack.` },
      ],
    };
  }

  const selectedSet = new Set(
    options.selectedActivityIds.length > 0 ? options.selectedActivityIds : enquiry.activityIds
  );
  const activities = pack.activities.filter((a) => selectedSet.has(a.id));

  if (activities.length === 0) {
    return {
      ok: false,
      error: [
        { severity: 'error', code: 'NO_ACTIVITIES_SELECTED', path: 'options.selectedActivityIds', message: 'Select at least one activity to compile an assignment.' },
      ],
    };
  }

  const packHash = computePackHash(pack);
  const frozenCore = {
    kind: 'chronicle.assignment' as const,
    schemaVersion: 1 as const,
    assignmentId: `${pack.id}.${enquiry.id}.${options.scaffoldLevel}`,
    assignmentRevision: `${pack.revision}+${options.scaffoldLevel}`,
    createdAt: new Date().toISOString().slice(0, 10),
    packId: pack.id,
    packRevision: pack.revision,
    packHash,
    packReviewState: pack.reviewState,
    compilerVersion: COMPILER_VERSION,
    options: {
      ...options,
      selectedActivityIds: activities.map((a) => a.id),
    },
    enquiry,
    activities,
    events: pack.events,
    entities: pack.entities,
    places: pack.places,
    sources: pack.sources,
    claims: pack.claims,
    relationships: pack.relationships,
    diagnosticRules: pack.diagnosticRules,
  };

  const assignmentHash = hashCanonicalSync(frozenCore);

  return {
    ok: true,
    value: {
      ...frozenCore,
      assignmentHash,
    },
  };
}
