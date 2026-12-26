import { useMemo, useState } from 'react';
import { compileAssignment } from '../content/compiler.ts';
import { ALL_SKILL_LABELS } from '../content/registry.ts';
import {
  downloadAssignmentJson,
  downloadStandaloneHtml,
  exportResponsesCsv,
  parseResponseImport,
} from '../export/artifacts.ts';
import type {
  FrozenAssignment,
  Id,
  Pack,
  ResponseBundle,
  ScaffoldLevel,
  TeacherReviewEntry,
} from '../core/types.ts';
import { CheckStatusBadge, ReviewStateBadge } from './components/Badges.tsx';

interface TeacherStudioProps {
  packs: Pack[];
  savedAssignments: FrozenAssignment[];
  importedResponses: ResponseBundle[];
  onFreezeAssignment: (assignment: FrozenAssignment) => void;
  onLaunchStudent: (assignment: FrozenAssignment) => void;
  onLaunchClassroom: (assignment: FrozenAssignment) => void;
  onImportResponses: (responses: ResponseBundle[]) => void;
  onUpdateResponseReview: (responseId: Id, review: TeacherReviewEntry) => void;
}

export function TeacherStudio({
  packs,
  savedAssignments,
  importedResponses,
  onFreezeAssignment,
  onLaunchStudent,
  onLaunchClassroom,
  onImportResponses,
  onUpdateResponseReview,
}: TeacherStudioProps) {
  const [subTab, setSubTab] = useState<'catalogue' | 'reviews'>('catalogue');
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedPackId, setSelectedPackId] = useState<Id>(packs[0]?.id ?? '');
  const [scaffold, setScaffold] = useState<ScaffoldLevel>('partially-structured');
  const [teacherInstructions, setTeacherInstructions] = useState('');
  const [selectedActIds, setSelectedActIds] = useState<Id[]>([]);
  const [compileNotice, setCompileNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [lastCompiled, setLastCompiled] = useState<FrozenAssignment | null>(null);
  const [showRubricPrint, setShowRubricPrint] = useState(false);

  // Response import preview state
  const [importPreview, setImportPreview] = useState<{
    pending: ResponseBundle[];
    duplicates: string[];
    errors: string[];
  } | null>(null);
  const [activeResponseId, setActiveResponseId] = useState<Id | null>(importedResponses[0]?.responseId ?? null);

  const filteredPacks = useMemo(() => {
    return packs.filter((p) => {
      if (statusFilter !== 'all' && p.reviewState !== statusFilter) return false;
      if (skillFilter !== 'all') {
        const hasSkill = p.activities.some((a) => a.skills.includes(skillFilter as never));
        if (!hasSkill) return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${p.title} ${p.subtitle} ${p.periodLabel} ${p.scope} ${p.enquiries.map((e) => e.question).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [packs, search, skillFilter, statusFilter]);

  const activePack = packs.find((p) => p.id === selectedPackId) ?? packs[0];
  const activeEnquiry = activePack?.enquiries[0];

  const effectiveSelectedActs = useMemo(() => {
    if (!activeEnquiry) return [];
    if (selectedActIds.length === 0) return activeEnquiry.activityIds;
    return activeEnquiry.activityIds.filter((id) => selectedActIds.includes(id));
  }, [activeEnquiry, selectedActIds]);

  function handleSelectPack(packId: Id) {
    setSelectedPackId(packId);
    setSelectedActIds([]);
    setCompileNotice(null);
    setLastCompiled(null);
  }

  function toggleActivity(actId: Id) {
    if (!activeEnquiry) return;
    const base = selectedActIds.length === 0 ? [...activeEnquiry.activityIds] : [...selectedActIds];
    if (base.includes(actId)) {
      if (base.length <= 1) return; // Keep at least one activity
      setSelectedActIds(base.filter((id) => id !== actId));
    } else {
      setSelectedActIds([...base, actId]);
    }
  }

  function buildFrozen(): FrozenAssignment | null {
    if (!activePack || !activeEnquiry) return null;
    const res = compileAssignment(activePack, {
      enquiryId: activeEnquiry.id,
      scaffoldLevel: scaffold,
      selectedActivityIds: effectiveSelectedActs,
      teacherInstructions,
      includeProbes: true,
      maxProbes: 2,
      showMetadataHints: scaffold === 'guided',
    });
    if (!res.ok) {
      setCompileNotice({
        kind: 'err',
        text: `Cannot freeze assignment: ${res.error.map((e) => e.message).join(' ')}`,
      });
      return null;
    }
    setLastCompiled(res.value);
    onFreezeAssignment(res.value);
    setCompileNotice({
      kind: 'ok',
      text: `Frozen assignment validated (hash ${res.value.assignmentHash.slice(0, 12)}). Ready for student preview, offline HTML export, or print.`,
    });
    return res.value;
  }

  async function handleResponseFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const existingIds = new Set(importedResponses.map((r) => r.responseId));
    const pending: ResponseBundle[] = [];
    const duplicates: string[] = [];
    const errors: string[] = [];

    for (const file of Array.from(files).slice(0, 50)) {
      const text = await file.text();
      const parsed = parseResponseImport(text);
      if (!parsed.ok) {
        errors.push(`${file.name}: ${parsed.error}`);
        continue;
      }
      if (existingIds.has(parsed.response.responseId)) {
        duplicates.push(`${file.name} (${parsed.response.responseId})`);
      }
      pending.push(parsed.response);
    }

    setImportPreview({ pending, duplicates, errors });
  }

  function commitImport() {
    if (!importPreview || importPreview.pending.length === 0) return;
    onImportResponses(importPreview.pending);
    setActiveResponseId(importPreview.pending[0].responseId);
    setImportPreview(null);
  }

  const activeResponse = importedResponses.find((r) => r.responseId === activeResponseId) ?? importedResponses[0] ?? null;
  const activeRespPack = activeResponse ? packs.find((p) => p.id === activeResponse.packId) : null;
  const activeRespRubric = activeRespPack?.enquiries[0]?.rubric ?? [];

  return (
    <div className="stack-lg">
      <section className="card-header" style={{ borderBottom: '2px solid var(--ink)', paddingBottom: '0.85rem' }}>
        <div>
          <h1>Teacher Studio</h1>
          <p className="muted" style={{ marginBottom: 0 }}>
            Choose a ready enquiry, adapt scaffold level, freeze an immutable lesson revision, and export offline-ready files — no login or server needed.
          </p>
        </div>
        <div className="btn-row no-print">
          <button
            type="button"
            className={`btn ${subTab === 'catalogue' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('catalogue')}
          >
            Enquiry catalogue ({packs.length})
          </button>
          <button
            type="button"
            className={`btn ${subTab === 'reviews' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('reviews')}
          >
            Response review ({importedResponses.length})
          </button>
        </div>
      </section>

      {subTab === 'catalogue' && (
        <div className="stack-lg">
          {/* Search & filter bar */}
          <div className="card no-print">
            <div className="filter-bar">
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="cat-search">Search topic or question</label>
                <input
                  id="cat-search"
                  type="search"
                  placeholder="e.g. suffrage, 1918, Constitution…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="cat-skill">Skill focus</label>
                <select id="cat-skill" value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)}>
                  <option value="all">All skills</option>
                  {Object.entries(ALL_SKILL_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="cat-status">Review status</label>
                <select id="cat-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="all">All statuses</option>
                  <option value="technical-preview">Technical preview (draft)</option>
                  <option value="draft">Private draft (unreviewed)</option>
                  <option value="reviewed">Reviewed</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid-2">
            {filteredPacks.map((pack) => {
              const enq = pack.enquiries[0];
              const isSelected = activePack?.id === pack.id;
              return (
                <article
                  key={pack.id}
                  className="card stack-sm"
                  style={{
                    borderColor: isSelected ? 'var(--ink)' : 'var(--border)',
                    borderWidth: isSelected ? '2px' : '1px',
                  }}
                >
                  <div className="btn-row" style={{ justifyContent: 'space-between' }}>
                    <span className="mono small muted">{pack.id} · {pack.periodLabel}</span>
                    <ReviewStateBadge state={pack.reviewState} />
                  </div>
                  <h2 style={{ marginBottom: '0.2rem' }}>{pack.title}</h2>
                  <p style={{ fontWeight: 600, color: 'var(--ink-soft)', marginBottom: '0.25rem' }}>
                    {enq?.question ?? pack.subtitle}
                  </p>
                  <p className="small muted">{pack.scope}</p>
                  <div className="btn-row small">
                    <span className="badge">{pack.ageBand}</span>
                    <span className="badge">{enq?.durationMinutes ?? 30} min</span>
                    <span className="badge">{pack.sources.length} sources</span>
                    <span className="badge">{pack.activities.length} activities</span>
                  </div>
                  <div className="btn-row" style={{ marginTop: '0.5rem' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${isSelected ? 'btn-primary' : ''}`}
                      onClick={() => handleSelectPack(pack.id)}
                    >
                      {isSelected ? 'Selected for prep' : 'Select enquiry'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-teal"
                      onClick={() => {
                        const res = compileAssignment(pack, {
                          enquiryId: pack.enquiries[0].id,
                          scaffoldLevel: scaffold,
                          selectedActivityIds: pack.enquiries[0].activityIds,
                          teacherInstructions: '',
                          includeProbes: true,
                          maxProbes: 2,
                          showMetadataHints: scaffold === 'guided',
                        });
                        if (res.ok) {
                          onFreezeAssignment(res.value);
                          onLaunchStudent(res.value);
                        }
                      }}
                    >
                      Launch student preview
                    </button>
                  </div>
                </article>
              );
            })}
            {filteredPacks.length === 0 && (
              <div className="card">
                <p className="muted">No packs match your current filters. Clear the search box to view all available enquiries.</p>
              </div>
            )}
          </div>

          {/* 5-minute lesson preparation & freeze panel */}
          {activePack && activeEnquiry && (
            <section className="card stack-md" aria-label="Lesson preparation and export">
              <div className="card-header">
                <div>
                  <h2>Prepare &amp; freeze: {activeEnquiry.title}</h2>
                  <p className="small muted" style={{ marginBottom: 0 }}>
                    Validating &amp; freezing builds an immutable revision snapshot with SHA-256 hash. Edits always create a new revision.
                  </p>
                </div>
                <span className="badge mono">{activePack.id} rev {activePack.revision}</span>
              </div>

              {activeEnquiry.contentNotice && (
                <div className="callout callout-accent">
                  <strong>Status &amp; content notice:</strong> {activeEnquiry.contentNotice}
                </div>
              )}

              <div className="grid-2">
                <div className="stack-sm">
                  <div className="field">
                    <label htmlFor="prep-scaffold">Scaffold level (assistance, not ability label)</label>
                    <select
                      id="prep-scaffold"
                      value={scaffold}
                      onChange={(e) => setScaffold(e.target.value as ScaffoldLevel)}
                    >
                      <option value="guided">Guided (extra hints &amp; sentence frames)</option>
                      <option value="partially-structured">Partially structured (default)</option>
                      <option value="independent">Independent (minimal hints)</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="prep-notes">Optional teacher instructions for students</label>
                    <textarea
                      id="prep-notes"
                      placeholder="e.g. Complete activities 1–3 in pairs, then export your response bundle…"
                      value={teacherInstructions}
                      onChange={(e) => setTeacherInstructions(e.target.value)}
                    />
                  </div>
                </div>

                <div className="stack-sm">
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Included activities</div>
                  {activePack.activities
                    .filter((a) => activeEnquiry.activityIds.includes(a.id))
                    .map((act) => {
                      const checked = effectiveSelectedActs.includes(act.id);
                      return (
                        <label
                          key={act.id}
                          style={{
                            display: 'flex',
                            gap: '0.55rem',
                            alignItems: 'flex-start',
                            padding: '0.45rem 0.6rem',
                            border: '1px solid var(--border)',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            background: checked ? 'var(--neutral)' : '#fff',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleActivity(act.id)}
                            style={{ width: 'auto', minHeight: 'auto', marginTop: '0.2rem' }}
                          />
                          <span>
                            <span className="small" style={{ fontWeight: 600, display: 'block' }}>{act.title}</span>
                            <span className="muted" style={{ fontSize: '0.78rem' }}>
                              {act.kind} · {act.durationMinutes} min
                            </span>
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>

              {compileNotice && (
                <div className={`callout ${compileNotice.kind === 'ok' ? 'callout-teal' : 'callout-warning'}`} role="status">
                  {compileNotice.text}
                </div>
              )}

              <div className="btn-row no-print">
                <button type="button" className="btn btn-primary" onClick={buildFrozen}>
                  Freeze &amp; validate revision
                </button>
                <button
                  type="button"
                  className="btn btn-teal"
                  onClick={() => {
                    const a = lastCompiled ?? buildFrozen();
                    if (a) onLaunchStudent(a);
                  }}
                >
                  Open Student Player
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    const a = lastCompiled ?? buildFrozen();
                    if (a) onLaunchClassroom(a);
                  }}
                >
                  Project in Classroom Mode
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    const a = lastCompiled ?? buildFrozen();
                    if (a) downloadStandaloneHtml(a);
                  }}
                >
                  Export offline HTML
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    const a = lastCompiled ?? buildFrozen();
                    if (a) downloadAssignmentJson(a);
                  }}
                >
                  Export assignment JSON
                </button>
                <button type="button" className="btn" onClick={() => window.print()}>
                  Print worksheet
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowRubricPrint((v) => !v)}
                >
                  {showRubricPrint ? 'Hide teacher guide & rubric' : 'View teacher guide & rubric'}
                </button>
              </div>

              {showRubricPrint && (
                <div className="card-tint stack-sm">
                  <h3>Teacher guide (kept separate from student HTML)</h3>
                  <p className="small">{activeEnquiry.teacherGuide}</p>
                  <p className="small"><strong>Example benchmark note:</strong> {activeEnquiry.exampleNote}</p>
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Criterion</th>
                          <th>Emerging</th>
                          <th>Developing</th>
                          <th>Secure</th>
                          <th>Strong</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeEnquiry.rubric.map((r) => (
                          <tr key={r.id}>
                            <td>
                              <strong>{r.label}</strong>
                              <div className="muted" style={{ fontSize: '0.78rem' }}>{r.description}</div>
                            </td>
                            {r.levels.map((l) => (
                              <td key={l.label} className="small">{l.descriptor}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {savedAssignments.length > 0 && (
                <div className="small muted">
                  Saved frozen revisions in local browser storage: {savedAssignments.length}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {subTab === 'reviews' && (
        <div className="stack-md">
          <div className="card stack-sm no-print">
            <div className="card-header">
              <div>
                <h2>Import student response bundles</h2>
                <p className="small muted" style={{ marginBottom: 0 }}>
                  Accepts `.chronicle-response.json` files. Files are validated and previewed before committing. No automatic essay grade is calculated.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                disabled={importedResponses.length === 0}
                onClick={() => exportResponsesCsv(importedResponses)}
              >
                Export CSV report
              </button>
            </div>
            <input
              type="file"
              accept=".json,application/json"
              multiple
              onChange={(e) => void handleResponseFiles(e.target.files)}
              aria-label="Import Chronicle response JSON files"
            />

            {importPreview && (
              <div className="callout callout-accent stack-sm">
                <strong>Import preview:</strong> {importPreview.pending.length} valid response(s) ready to import.
                {importPreview.duplicates.length > 0 && (
                  <div className="small">Duplicate ID(s) will update existing record: {importPreview.duplicates.join(', ')}</div>
                )}
                {importPreview.errors.length > 0 && (
                  <div className="small" style={{ color: 'var(--warning)' }}>
                    Rejected: {importPreview.errors.join(' · ')}
                  </div>
                )}
                <div className="btn-row">
                  <button type="button" className="btn btn-primary btn-sm" onClick={commitImport} disabled={importPreview.pending.length === 0}>
                    Confirm import
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => setImportPreview(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {importedResponses.length === 0 ? (
            <div className="card">
              <h3>No response bundles imported yet</h3>
              <p className="muted small">
                Students can export a `.chronicle-response.json` file from the Student Player. Import one here to inspect checked reasoning outcomes alongside open teacher-review prose.
              </p>
            </div>
          ) : (
            <div className="player-layout">
              <div className="card stack-sm">
                <h3>Imported submissions</h3>
                {importedResponses.map((resp) => (
                  <button
                    key={resp.responseId}
                    type="button"
                    className={`order-item ${activeResponse?.responseId === resp.responseId ? 'btn-primary' : ''}`}
                    style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
                    onClick={() => setActiveResponseId(resp.responseId)}
                  >
                    <span>
                      <strong>{resp.alias || 'Guest student'}</strong>
                      <span className="mono small" style={{ display: 'block', opacity: 0.85 }}>
                        {resp.packId} · hash {resp.assignmentHash.slice(0, 10)}
                      </span>
                    </span>
                    <span className="badge">{Object.keys(resp.attempts).length} tasks</span>
                  </button>
                ))}
              </div>

              {activeResponse && (
                <div className="card stack-md">
                  <div className="card-header">
                    <div>
                      <h3>{activeResponse.alias || 'Guest student'}</h3>
                      <p className="mono small muted" style={{ margin: 0 }}>
                        Pack {activeResponse.packId} rev {activeResponse.packRevision} · Scaffold: {activeResponse.scaffoldLevel}
                      </p>
                    </div>
                  </div>

                  {Object.values(activeResponse.attempts).map((att) => (
                    <div key={att.activityId} className="card-tint stack-sm">
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <strong className="mono small">{att.activityId}</strong>
                        <span className="badge">Attempts: {att.attemptCount}</span>
                      </div>
                      <div className="btn-row">
                        {att.checks.map((ch, idx) => (
                          <CheckStatusBadge key={idx} status={ch.status} />
                        ))}
                      </div>
                      {att.response.kind === 'argument-builder' && (
                        <div className="small stack-sm" style={{ background: '#fff', padding: '0.65rem', borderRadius: '4px', border: '1px solid var(--border)' }}>
                          <div><strong>Claim:</strong> {att.response.draft.claim || '(blank)'}</div>
                          <div><strong>Reasoning:</strong> {att.response.draft.reasoning || '(blank)'}</div>
                          <div><strong>Counterpoint:</strong> {att.response.draft.counterpoint || '(blank)'}</div>
                          <div><strong>Evidence linked:</strong> {att.response.draft.evidenceItems.map((e) => e.fragmentId).join(', ') || '(none)'}</div>
                        </div>
                      )}
                      {att.diagnoses.length > 0 && (
                        <div className="small muted">
                          Candidate observations: {att.diagnoses.map((d) => `${d.ruleCode} (${d.state})`).join(' · ')}
                        </div>
                      )}
                    </div>
                  ))}

                  <div className="stack-sm">
                    <h4>Human rubric annotation (no automatic overall mark)</h4>
                    {activeRespRubric.map((crit) => {
                      const currentVal = activeResponse.teacherReview?.criterionLevels[crit.id] ?? 'Not assessed';
                      return (
                        <div key={crit.id} className="field" style={{ marginBottom: '0.4rem' }}>
                          <label htmlFor={`rub-${crit.id}`}>{crit.label}</label>
                          <select
                            id={`rub-${crit.id}`}
                            value={currentVal}
                            onChange={(e) => {
                              const prev = activeResponse.teacherReview ?? {
                                reviewedAt: new Date().toISOString(),
                                reviewerNote: '',
                                criterionLevels: {},
                                activityAnnotations: {},
                              };
                              onUpdateResponseReview(activeResponse.responseId, {
                                ...prev,
                                reviewedAt: new Date().toISOString(),
                                criterionLevels: {
                                  ...prev.criterionLevels,
                                  [crit.id]: e.target.value as TeacherReviewEntry['criterionLevels'][string],
                                },
                              });
                            }}
                          >
                            <option value="Not assessed">Not assessed</option>
                            <option value="Emerging">Emerging</option>
                            <option value="Developing">Developing</option>
                            <option value="Secure">Secure</option>
                            <option value="Strong">Strong</option>
                          </select>
                        </div>
                      );
                    })}
                    <div className="field">
                      <label htmlFor="teacher-overall-note">Reviewer note</label>
                      <textarea
                        id="teacher-overall-note"
                        placeholder="Record strengths, alternative interpretations considered, or next steps…"
                        value={activeResponse.teacherReview?.reviewerNote ?? ''}
                        onChange={(e) => {
                          const prev = activeResponse.teacherReview ?? {
                            reviewedAt: new Date().toISOString(),
                            reviewerNote: '',
                            criterionLevels: {},
                            activityAnnotations: {},
                          };
                          onUpdateResponseReview(activeResponse.responseId, {
                            ...prev,
                            reviewedAt: new Date().toISOString(),
                            reviewerNote: e.target.value,
                          });
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
