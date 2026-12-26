import { useMemo, useState } from 'react';
import { makeUniqueId } from '../core/limits.ts';
import {
  checkChronologyOrder,
  formatTemporalExtent,
} from '../core/temporal.ts';
import { EDGE_KIND_LABELS, evaluateRelationTask } from '../engines/atlas.ts';
import { evaluateArgumentStructure } from '../engines/argument.ts';
import { evaluateContrastTask } from '../engines/contrast.ts';
import { evaluateEvidenceLensTask } from '../engines/lens.ts';
import { downloadResponseJson } from '../export/artifacts.ts';
import {
  applyProbeResponse,
  diagnoseFromChecks,
  skipDiagnosisProbe,
} from '../learning/intervention.ts';
import type {
  ActivityAttemptRecord,
  ActivityRecord,
  ActivityResponseData,
  Check,
  DiagnosisRecord,
  EdgeKind,
  EvidenceRef,
  FrozenAssignment,
  Id,
  OriginRelation,
  ResponseBundle,
  StudentContrastCell,
  StudentEdge,
} from '../core/types.ts';
import { AccessibleTimeline, CheckStatusBadge, ReviewStateBadge } from './components/Badges.tsx';
import { LensPanel } from './components/LensPanel.tsx';

interface StudentPlayerProps {
  assignment: FrozenAssignment;
  guestAlias: string;
  onChangeAlias: (alias: string) => void;
  existingDraft?: ResponseBundle;
  onSaveDraft: (bundle: ResponseBundle) => void;
}

export function StudentPlayer({
  assignment,
  guestAlias,
  onChangeAlias,
  existingDraft,
  onSaveDraft,
}: StudentPlayerProps) {
  const [activeActIdx, setActiveActIdx] = useState(0);
  const [showGlossary, setShowGlossary] = useState(false);

  const [bundle, setBundle] = useState<ResponseBundle>(() => {
    if (existingDraft && existingDraft.assignmentHash === assignment.assignmentHash) {
      return existingDraft;
    }
    return {
      kind: 'chronicle.response',
      schemaVersion: 1,
      responseId: makeUniqueId('resp'),
      alias: guestAlias,
      assignmentId: assignment.assignmentId,
      assignmentHash: assignment.assignmentHash,
      packId: assignment.packId,
      packRevision: assignment.packRevision,
      packHash: assignment.packHash,
      scaffoldLevel: assignment.options.scaffoldLevel,
      exportedAt: new Date().toISOString(),
      attempts: {},
      bookmarkedFragmentIds: [],
      annotations: {},
    };
  });

  const activeActivity = assignment.activities[activeActIdx] ?? assignment.activities[0];
  const currentAttempt = activeActivity ? bundle.attempts[activeActivity.id] : undefined;

  // Helpers to update draft persistently
  function commitBundle(next: ResponseBundle) {
    setBundle(next);
    onSaveDraft({ ...next, alias: guestAlias, exportedAt: new Date().toISOString() });
  }

  function toggleBookmark(fragmentId: Id) {
    const exists = bundle.bookmarkedFragmentIds.includes(fragmentId);
    const nextIds = exists
      ? bundle.bookmarkedFragmentIds.filter((id) => id !== fragmentId)
      : [...bundle.bookmarkedFragmentIds, fragmentId];
    commitBundle({ ...bundle, bookmarkedFragmentIds: nextIds });
  }

  function saveActivityResponse(
    activity: ActivityRecord,
    response: ActivityResponseData,
    checks: Check[]
  ) {
    const prev = bundle.attempts[activity.id];
    const diagnoses = diagnoseFromChecks(
      activity.kind,
      checks,
      assignment.diagnosticRules,
      prev?.diagnoses ?? [],
      assignment.options.maxProbes
    );

    const record: ActivityAttemptRecord = {
      activityId: activity.id,
      attemptCount: (prev?.attemptCount ?? 0) + 1,
      response,
      checks,
      observations: prev?.observations ?? [],
      diagnoses,
      updatedAt: new Date().toISOString(),
    };

    commitBundle({
      ...bundle,
      attempts: {
        ...bundle.attempts,
        [activity.id]: record,
      },
    });
  }

  function updateDiagnosis(activityId: Id, updated: DiagnosisRecord) {
    const att = bundle.attempts[activityId];
    if (!att) return;
    commitBundle({
      ...bundle,
      attempts: {
        ...bundle.attempts,
        [activityId]: {
          ...att,
          diagnoses: att.diagnoses.map((d) => (d.ruleId === updated.ruleId ? updated : d)),
        },
      },
    });
  }

  // Per-activity local draft state initialized cleanly
  const eventMap = useMemo(
    () => new Map(assignment.events.map((e) => [e.id, e])),
    [assignment.events]
  );

  // Chronology local state
  const [orderIds, setOrderIds] = useState<Id[]>(() => {
    const chronoAct = assignment.activities.find((a) => a.config.kind === 'chronology-order');
    if (chronoAct && bundle.attempts[chronoAct.id]?.response.kind === 'chronology-order') {
      return (bundle.attempts[chronoAct.id].response as { kind: 'chronology-order'; orderedEventIds: Id[] }).orderedEventIds;
    }
    return chronoAct && chronoAct.config.kind === 'chronology-order'
      ? [...chronoAct.config.eventIds]
      : [];
  });

  // Atlas local state
  const [edges, setEdges] = useState<StudentEdge[]>(() => {
    const act = assignment.activities.find((a) => a.config.kind === 'relation-graph');
    if (act && bundle.attempts[act.id]?.response.kind === 'relation-graph') {
      return (bundle.attempts[act.id].response as { kind: 'relation-graph'; edges: StudentEdge[] }).edges;
    }
    return [];
  });
  const [edgeFrom, setEdgeFrom] = useState<Id>(assignment.events[0]?.id ?? '');
  const [edgeTo, setEdgeTo] = useState<Id>(assignment.events[1]?.id ?? assignment.events[0]?.id ?? '');
  const [edgeKind, setEdgeKind] = useState<EdgeKind>('contributes-to');
  const [edgeFragId, setEdgeFragId] = useState<Id>('');
  const [edgeNote, setEdgeNote] = useState('');

  // Lens local state
  const [lensSelections, setLensSelections] = useState<Record<Id, Id[]>>({});
  const [lensOrigins, setLensOrigins] = useState<Record<Id, OriginRelation | ''>>({});

  // Contrast local state
  const [contrastCells, setContrastCells] = useState<StudentContrastCell[]>([]);
  const [contrastCriterion, setContrastCriterion] = useState<Id>('');
  const [contrastNote, setContrastNote] = useState('');

  // Argument local state
  const [argClaim, setArgClaim] = useState('');
  const [argEvidence, setArgEvidence] = useState<{ id: Id; fragmentId: Id; note: string }[]>([]);
  const [argReasoning, setArgReasoning] = useState('');
  const [argCounterpoint, setArgCounterpoint] = useState('');

  const allFragments = useMemo(() => {
    const list: { sourceId: Id; sourceTitle: string; fragmentId: Id; label: string }[] = [];
    for (const s of assignment.sources) {
      for (const f of s.fragments) {
        list.push({
          sourceId: s.id,
          sourceTitle: s.title,
          fragmentId: f.id,
          label: `${f.id} — ${s.title}`,
        });
      }
    }
    return list;
  }, [assignment.sources]);

  function findEvidenceRef(fragmentId: Id): EvidenceRef[] {
    for (const s of assignment.sources) {
      const f = s.fragments.find((frag) => frag.id === fragmentId);
      if (f) {
        return [
          {
            packId: assignment.packId,
            packRevision: assignment.packRevision,
            sourceId: s.id,
            fragmentId: f.id,
          },
        ];
      }
    }
    return [];
  }

  function handleInsertFromLens(fragmentId: Id) {
    if (!activeActivity) return;
    if (activeActivity.kind === 'relation-graph') {
      setEdgeFragId(fragmentId);
    } else if (activeActivity.kind === 'argument-builder') {
      if (!argEvidence.some((e) => e.fragmentId === fragmentId)) {
        setArgEvidence([...argEvidence, { id: makeUniqueId('ev'), fragmentId, note: '' }]);
      }
    } else if (activeActivity.kind === 'evidence-lens' && activeActivity.config.kind === 'evidence-lens') {
      const firstSq = activeActivity.config.subQuestions[0];
      if (firstSq) {
        const cur = lensSelections[firstSq.id] ?? [];
        if (!cur.includes(fragmentId)) {
          setLensSelections({ ...lensSelections, [firstSq.id]: [...cur, fragmentId] });
        }
      }
    }
  }

  function moveOrderItem(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= orderIds.length) return;
    const copy = [...orderIds];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setOrderIds(copy);
  }

  const completedCount = Object.keys(bundle.attempts).length;

  return (
    <div className="stack-md">
      {/* Guest & shared device notice (CH-F01) */}
      <div className="card-tint no-print" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
        <div className="small">
          <strong>Guest mode (no account required).</strong> Progress saves locally in this browser. On a shared device, export your response and clear local data before leaving.
        </div>
        <div className="btn-row">
          <label htmlFor="student-alias" className="small" style={{ fontWeight: 600 }}>Optional local alias:</label>
          <input
            id="student-alias"
            type="text"
            placeholder="e.g. Table 3"
            value={guestAlias}
            onChange={(e) => onChangeAlias(e.target.value)}
            style={{ width: '160px', minHeight: '36px', padding: '0.3rem 0.55rem' }}
          />
          <button
            type="button"
            className="btn btn-sm btn-teal"
            onClick={() => downloadResponseJson({ ...bundle, alias: guestAlias, exportedAt: new Date().toISOString() }, assignment.enquiry.title)}
          >
            Export response JSON
          </button>
        </div>
      </div>

      {/* Enquiry header */}
      <section className="enquiry-header stack-sm">
        <div className="btn-row" style={{ justifyContent: 'space-between' }}>
          <span className="mono small muted">
            {assignment.packId} · rev {assignment.packRevision} · Scaffold: {assignment.options.scaffoldLevel}
          </span>
          <div className="btn-row">
            <ReviewStateBadge state={assignment.packReviewState} />
            <span className="badge badge-teal">{completedCount} / {assignment.activities.length} checked</span>
          </div>
        </div>
        <h1>{assignment.enquiry.question}</h1>
        <p className="muted" style={{ marginBottom: '0.25rem' }}>{assignment.enquiry.contextSummary}</p>
        {assignment.options.teacherInstructions && (
          <div className="callout callout-accent small">
            <strong>Teacher note:</strong> {assignment.options.teacherInstructions}
          </div>
        )}

        <div className="btn-row no-print">
          <button type="button" className="btn btn-sm" onClick={() => setShowGlossary((v) => !v)}>
            {showGlossary ? 'Hide glossary' : `Glossary (${assignment.enquiry.glossary.length})`}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => window.print()}>
            Print worksheet
          </button>
        </div>

        {showGlossary && (
          <div className="card-tint small">
            <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'minmax(140px, auto) 1fr', gap: '0.35rem 1rem' }}>
              {assignment.enquiry.glossary.map((g) => (
                <div key={g.term} style={{ display: 'contents' }}>
                  <dt style={{ fontWeight: 700 }}>{g.term}</dt>
                  <dd style={{ margin: 0 }}>{g.definition}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Activity stepper */}
        <nav className="activity-stepper no-print" aria-label="Enquiry activities">
          {assignment.activities.map((act, idx) => {
            const isDone = Boolean(bundle.attempts[act.id]);
            const isActive = idx === activeActIdx;
            return (
              <button
                key={act.id}
                type="button"
                className={`step-btn ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                onClick={() => setActiveActIdx(idx)}
              >
                <span>{isDone ? '✓' : idx + 1}</span>
                <span>{act.title.replace(/^\d+\.\s*/, '')}</span>
              </button>
            );
          })}
        </nav>
      </section>

      {/* Main split workspace */}
      <div className="player-layout">
        <main className="stack-md" aria-label="Active reasoning workspace">
          {activeActivity && (
            <section className="card stack-md">
              <div className="card-header">
                <div>
                  <h2>{activeActivity.title}</h2>
                  <p className="small muted" style={{ margin: 0 }}>
                    Scope: {activeActivity.scope} · ~{activeActivity.durationMinutes} min
                  </p>
                </div>
                <span className="badge">{activeActivity.kind}</span>
              </div>

              <p>{activeActivity.prompt}</p>

              <div className="callout small">
                <strong>Scaffold ({assignment.options.scaffoldLevel}):</strong>{' '}
                {activeActivity.scaffoldHints[assignment.options.scaffoldLevel]}
              </div>

              {/* MODULE 1: CHRONICLE */}
              {activeActivity.config.kind === 'chronology-order' && (
                <div className="stack-md">
                  <AccessibleTimeline
                    events={orderIds.map((id) => eventMap.get(id)).filter((e): e is NonNullable<typeof e> => Boolean(e))}
                  />
                  <div className="stack-sm" role="list" aria-label="Reorderable historical events">
                    {orderIds.map((id, idx) => {
                      const ev = eventMap.get(id);
                      if (!ev) return null;
                      return (
                        <div key={id} className="order-item" role="listitem">
                          <div style={{ flex: '1 1 220px' }}>
                            <span className="mono small muted" style={{ marginRight: '0.5rem' }}>#{idx + 1}</span>
                            <strong>{ev.label}</strong>
                            <div className="small muted">
                              <span className="mono">{formatTemporalExtent(ev.extent)}</span> · {ev.summary}
                            </div>
                          </div>
                          <div className="btn-row no-print">
                            <button
                              type="button"
                              className="btn btn-sm"
                              disabled={idx === 0}
                              onClick={() => moveOrderItem(idx, -1)}
                              aria-label={`Move ${ev.label} earlier`}
                            >
                              ↑ Earlier
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm"
                              disabled={idx === orderIds.length - 1}
                              onClick={() => moveOrderItem(idx, 1)}
                              aria-label={`Move ${ev.label} later`}
                            >
                              ↓ Later
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="btn-row no-print">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        const checks = checkChronologyOrder(
                          orderIds,
                          activeActivity.config as never,
                          assignment.events,
                          activeActivity.scope
                        );
                        saveActivityResponse(
                          activeActivity,
                          { kind: 'chronology-order', orderedEventIds: orderIds },
                          checks
                        );
                      }}
                    >
                      Check chronology order
                    </button>
                  </div>
                </div>
              )}

              {/* MODULE 2: ATLAS */}
              {activeActivity.config.kind === 'relation-graph' && (
                <div className="stack-md">
                  <div className="card-tint stack-sm no-print">
                    <h3 style={{ margin: 0 }}>Add typed relationship (keyboard-accessible alternative to dragging)</h3>
                    <div className="grid-3">
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label htmlFor="edge-from">From node</label>
                        <select id="edge-from" value={edgeFrom} onChange={(e) => setEdgeFrom(e.target.value)}>
                          {activeActivity.config.nodeIds.map((nid) => (
                            <option key={nid} value={nid}>{eventMap.get(nid)?.label ?? nid}</option>
                          ))}
                        </select>
                      </div>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label htmlFor="edge-kind">Relationship type</label>
                        <select id="edge-kind" value={edgeKind} onChange={(e) => setEdgeKind(e.target.value as EdgeKind)}>
                          {activeActivity.config.allowedKinds.map((k) => (
                            <option key={k} value={k}>{EDGE_KIND_LABELS[k]}</option>
                          ))}
                        </select>
                      </div>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label htmlFor="edge-to">To node</label>
                        <select id="edge-to" value={edgeTo} onChange={(e) => setEdgeTo(e.target.value)}>
                          {activeActivity.config.nodeIds.map((nid) => (
                            <option key={nid} value={nid}>{eventMap.get(nid)?.label ?? nid}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid-2">
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label htmlFor="edge-frag">Supporting source fragment (from Lens)</label>
                        <select id="edge-frag" value={edgeFragId} onChange={(e) => setEdgeFragId(e.target.value)}>
                          <option value="">(none selected yet)</option>
                          {allFragments.map((f) => (
                            <option key={f.fragmentId} value={f.fragmentId}>{f.label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label htmlFor="edge-note">Brief rationale</label>
                        <input
                          id="edge-note"
                          type="text"
                          placeholder="Why does this relationship fit the evidence?"
                          value={edgeNote}
                          onChange={(e) => setEdgeNote(e.target.value)}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        const newEdge: StudentEdge = {
                          id: makeUniqueId('edge'),
                          fromId: edgeFrom,
                          toId: edgeTo,
                          kind: edgeKind,
                          evidenceRefs: edgeFragId ? findEvidenceRef(edgeFragId) : [],
                          note: edgeNote,
                        };
                        setEdges([...edges, newEdge]);
                        setEdgeNote('');
                      }}
                    >
                      + Add relationship link
                    </button>
                  </div>

                  {edges.length > 0 && (
                    <div className="stack-sm">
                      {edges.map((ed) => (
                        <div key={ed.id} className="order-item">
                          <div>
                            <strong>{eventMap.get(ed.fromId)?.label ?? ed.fromId}</strong>
                            <span className="badge" style={{ margin: '0 0.45rem' }}>{ed.kind}</span>
                            <strong>{eventMap.get(ed.toId)?.label ?? ed.toId}</strong>
                            <div className="small muted">
                              {ed.evidenceRefs.length > 0 ? `Evidence: ${ed.evidenceRefs.map((r) => r.fragmentId).join(', ')}` : 'No fragment attached yet'}
                              {ed.note ? ` · ${ed.note}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm btn-warning no-print"
                            onClick={() => setEdges(edges.filter((x) => x.id !== ed.id))}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="btn-row no-print">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        const checks = evaluateRelationTask(
                          edges,
                          activeActivity.config as never,
                          assignment.events
                        );
                        saveActivityResponse(
                          activeActivity,
                          { kind: 'relation-graph', edges },
                          checks
                        );
                      }}
                    >
                      Check relationships
                    </button>
                  </div>
                </div>
              )}

              {/* MODULE 3: LENS */}
              {activeActivity.config.kind === 'evidence-lens' && (
                <div className="stack-md">
                  {activeActivity.config.subQuestions.map((sq) => {
                    const selected = lensSelections[sq.id] ?? [];
                    return (
                      <div key={sq.id} className="card-tint stack-sm">
                        <p style={{ fontWeight: 700, marginBottom: '0.2rem' }}>{sq.prompt}</p>
                        <div className="stack-sm">
                          {allFragments.map((f) => {
                            const isChecked = selected.includes(f.fragmentId);
                            return (
                              <label
                                key={f.fragmentId}
                                style={{
                                  display: 'flex',
                                  gap: '0.5rem',
                                  alignItems: 'center',
                                  padding: '0.45rem 0.65rem',
                                  background: isChecked ? 'var(--teal-bg)' : '#fff',
                                  border: `1px solid ${isChecked ? 'var(--teal)' : 'var(--border)'}`,
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    const next = isChecked
                                      ? selected.filter((id) => id !== f.fragmentId)
                                      : [...selected, f.fragmentId];
                                    setLensSelections({ ...lensSelections, [sq.id]: next });
                                  }}
                                  style={{ width: 'auto', minHeight: 'auto' }}
                                />
                                <span className="small">
                                  <span className="mono" style={{ fontWeight: 700 }}>{f.fragmentId}</span> — {f.sourceTitle}
                                </span>
                              </label>
                            );
                          })}
                        </div>

                        {sq.corroborationPair && (
                          <div className="field" style={{ marginTop: '0.5rem', marginBottom: 0 }}>
                            <label htmlFor={`origin-${sq.id}`}>
                              Corroboration check: how are {sq.corroborationPair.sourceA} and {sq.corroborationPair.sourceB} related?
                            </label>
                            <select
                              id={`origin-${sq.id}`}
                              value={lensOrigins[sq.id] ?? ''}
                              onChange={(e) =>
                                setLensOrigins({
                                  ...lensOrigins,
                                  [sq.id]: e.target.value as OriginRelation | '',
                                })
                              }
                            >
                              <option value="">Select origin relationship…</option>
                              <option value="distinct-documented-origin">Distinct independent origins</option>
                              <option value="derivative-pair">Derivative copy / summary of the other (not independent)</option>
                              <option value="shared-origin-family">Shared origin family (not independent)</option>
                              <option value="unknown-dependence">Unknown dependence</option>
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div className="btn-row no-print">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        const checks = evaluateEvidenceLensTask(
                          lensSelections,
                          lensOrigins,
                          activeActivity.config as never,
                          assignment.sources
                        );
                        saveActivityResponse(
                          activeActivity,
                          {
                            kind: 'evidence-lens',
                            selections: lensSelections,
                            originJudgements: lensOrigins,
                            notes: {},
                          },
                          checks
                        );
                      }}
                    >
                      Check evidence &amp; corroboration
                    </button>
                  </div>
                </div>
              )}

              {/* MODULE 4: CONTRAST */}
              {activeActivity.config.kind === 'contrast-matrix' && (
                <div className="stack-md">
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Dimension</th>
                          {activeActivity.config.caseIds.map((cid) => (
                            <th key={cid}>{eventMap.get(cid)?.label ?? cid}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeActivity.config.dimensions.map((dim) => (
                          <tr key={dim.id}>
                            <td>
                              <strong>{dim.label}</strong>
                              <div className="small muted">{dim.description}</div>
                            </td>
                            {activeActivity.config.kind === 'contrast-matrix' &&
                              activeActivity.config.caseIds.map((cid) => {
                                const existing = contrastCells.find(
                                  (c) => c.caseId === cid && c.dimensionId === dim.id
                                );
                                return (
                                  <td key={cid}>
                                    <textarea
                                      aria-label={`${dim.label} for ${eventMap.get(cid)?.label ?? cid}`}
                                      style={{ minHeight: '68px' }}
                                      placeholder="Compare using the same dimension…"
                                      value={existing?.text ?? ''}
                                      onChange={(e) => {
                                        const text = e.target.value;
                                        setContrastCells((prev) => {
                                          const rest = prev.filter(
                                            (c) => !(c.caseId === cid && c.dimensionId === dim.id)
                                          );
                                          return [
                                            ...rest,
                                            { caseId: cid, dimensionId: dim.id, text, fragmentIds: existing?.fragmentIds ?? [] },
                                          ];
                                        });
                                      }}
                                    />
                                    <select
                                      aria-label={`Link evidence for ${dim.label} (${cid})`}
                                      style={{ marginTop: '0.35rem', minHeight: '36px', fontSize: '0.82rem' }}
                                      value={existing?.fragmentIds[0] ?? ''}
                                      onChange={(e) => {
                                        const fid = e.target.value;
                                        setContrastCells((prev) => {
                                          const rest = prev.filter(
                                            (c) => !(c.caseId === cid && c.dimensionId === dim.id)
                                          );
                                          return [
                                            ...rest,
                                            {
                                              caseId: cid,
                                              dimensionId: dim.id,
                                              text: existing?.text ?? '',
                                              fragmentIds: fid ? [fid] : [],
                                            },
                                          ];
                                        });
                                      }}
                                    >
                                      <option value="">Attach fragment…</option>
                                      {allFragments.map((f) => (
                                        <option key={f.fragmentId} value={f.fragmentId}>{f.fragmentId}</option>
                                      ))}
                                    </select>
                                  </td>
                                );
                              })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="grid-2">
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label htmlFor="contrast-crit">Declared significance criterion</label>
                      <select
                        id="contrast-crit"
                        value={contrastCriterion}
                        onChange={(e) => setContrastCriterion(e.target.value)}
                      >
                        <option value="">Choose a criterion…</option>
                        {activeActivity.config.significanceCriteria.map((sc) => (
                          <option key={sc.id} value={sc.id}>{sc.label} — {sc.prompt}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label htmlFor="contrast-just">Justify your judgement under that criterion</label>
                      <input
                        id="contrast-just"
                        type="text"
                        placeholder="State why your criterion leads to your conclusion…"
                        value={contrastNote}
                        onChange={(e) => setContrastNote(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="btn-row no-print">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        const checks = evaluateContrastTask(
                          contrastCells,
                          contrastCriterion,
                          contrastNote,
                          activeActivity.config as never
                        );
                        saveActivityResponse(
                          activeActivity,
                          {
                            kind: 'contrast-matrix',
                            cells: contrastCells,
                            selectedCriterionId: contrastCriterion,
                            significanceNote: contrastNote,
                          },
                          checks
                        );
                      }}
                    >
                      Check comparison structure
                    </button>
                  </div>
                </div>
              )}

              {/* MODULE 5: ARGUMENT */}
              {activeActivity.config.kind === 'argument-builder' && (
                <div className="stack-md">
                  <div className="callout callout-accent small">
                    <strong>Structure check only:</strong> Chronicle checks whether claims, linked evidence, reasoning, and counterpoints are present. It never grades or rewrites your historical prose.
                  </div>

                  <div className="field">
                    <label htmlFor="arg-claim">Your claim</label>
                    <textarea
                      id="arg-claim"
                      placeholder={activeActivity.config.sentenceFrames.claim}
                      value={argClaim}
                      onChange={(e) => setArgClaim(e.target.value)}
                    />
                  </div>

                  <div className="card-tint stack-sm">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong className="small">Linked evidence fragments ({argEvidence.length} / min {activeActivity.config.requiredMinEvidence})</strong>
                      <span className="small muted">Click "+ Attach to task" in the Evidence Desk</span>
                    </div>
                    {argEvidence.map((ev) => (
                      <div key={ev.id} className="order-item">
                        <div style={{ flex: '1 1 240px' }}>
                          <span className="mono small" style={{ fontWeight: 700 }}>{ev.fragmentId}</span>
                          <input
                            type="text"
                            placeholder="Explain how this fragment supports or limits your claim…"
                            value={ev.note}
                            onChange={(e) =>
                              setArgEvidence(
                                argEvidence.map((x) => (x.id === ev.id ? { ...x, note: e.target.value } : x))
                              )
                            }
                            style={{ marginTop: '0.35rem', minHeight: '36px' }}
                          />
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-warning"
                          onClick={() => setArgEvidence(argEvidence.filter((x) => x.id !== ev.id))}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    {argEvidence.length === 0 && (
                      <div className="btn-row">
                        <select
                          aria-label="Quick-attach evidence fragment"
                          onChange={(e) => {
                            if (e.target.value) {
                              handleInsertFromLens(e.target.value);
                              e.target.value = '';
                            }
                          }}
                          style={{ maxWidth: '340px' }}
                        >
                          <option value="">Or choose a fragment to link…</option>
                          {allFragments.map((f) => (
                            <option key={f.fragmentId} value={f.fragmentId}>{f.label}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="arg-reasoning">Reasoning (how evidence links to claim)</label>
                    <textarea
                      id="arg-reasoning"
                      placeholder={activeActivity.config.sentenceFrames.reasoning}
                      value={argReasoning}
                      onChange={(e) => setArgReasoning(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="arg-counter">Alternative interpretation / limitation / counterpoint</label>
                    <textarea
                      id="arg-counter"
                      placeholder={activeActivity.config.sentenceFrames.counterpoint}
                      value={argCounterpoint}
                      onChange={(e) => setArgCounterpoint(e.target.value)}
                    />
                  </div>

                  <div className="btn-row no-print">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        const draft = {
                          claim: argClaim,
                          evidenceItems: argEvidence,
                          reasoning: argReasoning,
                          counterpoint: argCounterpoint,
                          qualification: '',
                        };
                        const checks = evaluateArgumentStructure(
                          draft,
                          activeActivity.config as never,
                          assignment.sources
                        );
                        saveActivityResponse(
                          activeActivity,
                          { kind: 'argument-builder', draft },
                          checks
                        );
                      }}
                    >
                      Check argument structure
                    </button>
                  </div>
                </div>
              )}

              {/* Feedback & checks output */}
              {currentAttempt && (
                <div className="stack-sm" role="status" aria-live="polite" style={{ borderTop: '2px solid var(--border)', paddingTop: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0 }}>Scoped check feedback</h3>
                    <span className="small muted">Attempt #{currentAttempt.attemptCount}</span>
                  </div>
                  {currentAttempt.checks.map((ch, idx) => (
                    <div key={idx} className="order-item" style={{ alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <div className="btn-row" style={{ marginBottom: '0.25rem' }}>
                          <CheckStatusBadge status={ch.status} />
                          <span className="mono small muted">{ch.reasonCode}</span>
                        </div>
                        <p className="small" style={{ margin: 0 }}>{ch.message}</p>
                      </div>
                    </div>
                  ))}

                  {/* Optional discriminating diagnostic probes (CH-F15–16) */}
                  {currentAttempt.diagnoses.length > 0 && (
                    <div className="stack-sm" style={{ marginTop: '0.5rem' }}>
                      <h4>Optional reasoning probe (never diagnoses minds or ability)</h4>
                      {currentAttempt.diagnoses.map((diag) => {
                        const rule = assignment.diagnosticRules.find((r) => r.id === diag.ruleId);
                        if (!rule) return null;
                        return (
                          <div key={diag.ruleId} className="card-tint stack-sm">
                            <div className="btn-row" style={{ justifyContent: 'space-between' }}>
                              <strong className="small">{diag.ruleCode}: {diag.candidateLabel}</strong>
                              <span className="badge">{diag.state}</span>
                            </div>
                            <p className="small muted" style={{ margin: 0 }}>{diag.note}</p>
                            {rule.probe && diag.state === 'candidate' && !diag.skipped && (
                              <div className="stack-sm">
                                <p className="small" style={{ fontWeight: 600, margin: 0 }}>{rule.probe.question}</p>
                                <div className="btn-row">
                                  {rule.probe.options.map((opt) => (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      className="btn btn-sm"
                                      onClick={() => updateDiagnosis(activeActivity.id, applyProbeResponse(diag, rule, opt.id))}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    className="btn btn-sm"
                                    onClick={() => updateDiagnosis(activeActivity.id, skipDiagnosisProbe(diag))}
                                  >
                                    Skip probe
                                  </button>
                                </div>
                              </div>
                            )}
                            {diag.state === 'supported-pattern' && (
                              <div className="small">
                                <strong>Scaffold suggestion:</strong> {rule.scaffoldGuidance}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Activity navigation */}
              <div className="btn-row no-print" style={{ justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={activeActIdx === 0}
                  onClick={() => setActiveActIdx((i) => Math.max(0, i - 1))}
                >
                  ← Previous activity
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={activeActIdx >= assignment.activities.length - 1}
                  onClick={() => setActiveActIdx((i) => Math.min(assignment.activities.length - 1, i + 1))}
                >
                  Next activity →
                </button>
              </div>
            </section>
          )}
        </main>

        {/* Persistent Lens Evidence Desk */}
        <LensPanel
          sources={assignment.sources}
          bookmarkedIds={bundle.bookmarkedFragmentIds}
          onToggleBookmark={toggleBookmark}
          onInsertFragment={
            activeActivity?.kind === 'relation-graph' ||
            activeActivity?.kind === 'argument-builder' ||
            activeActivity?.kind === 'evidence-lens'
              ? handleInsertFromLens
              : undefined
          }
          insertLabel={
            activeActivity?.kind === 'relation-graph'
              ? 'Use in link'
              : activeActivity?.kind === 'argument-builder'
                ? 'Cite in argument'
                : 'Select fragment'
          }
        />
      </div>
    </div>
  );
}
