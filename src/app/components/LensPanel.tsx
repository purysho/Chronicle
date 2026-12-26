import { sanitizeExternalUrl } from '../../core/limits.ts';
import { formatTemporalExtent } from '../../core/temporal.ts';
import type { Id, SourceRecord } from '../../core/types.ts';

interface LensPanelProps {
  sources: SourceRecord[];
  bookmarkedIds: Id[];
  onToggleBookmark: (fragmentId: Id) => void;
  onInsertFragment?: (fragmentId: Id) => void;
  insertLabel?: string;
}

export function LensPanel({
  sources,
  bookmarkedIds,
  onToggleBookmark,
  onInsertFragment,
  insertLabel = 'Attach to task',
}: LensPanelProps) {
  const bookmarkSet = new Set(bookmarkedIds);

  return (
    <aside className="card lens-sticky stack-md" aria-label="Lens Evidence Desk">
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <h3 style={{ margin: 0 }}>Lens Evidence Desk</h3>
          <span className="badge">{bookmarkedIds.length} bookmarked</span>
        </div>
        <p className="small muted" style={{ marginTop: '0.25rem', marginBottom: 0 }}>
          Creation date and described event date are kept distinct. Sources sharing an origin family do not count as independent corroboration.
        </p>
      </div>

      <div className="stack-sm">
        {sources.map((src) => {
          const safeUrl = sanitizeExternalUrl(src.url);
          return (
            <details key={src.id} className="source-card" open={src.id.includes('1918') || src.id.includes('const')}>
              <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.92rem' }}>
                {src.title}
              </summary>
              <div className="stack-sm" style={{ marginTop: '0.6rem' }}>
                <div className="btn-row" style={{ gap: '0.35rem' }}>
                  <span className="badge">{src.relativeStatus}</span>
                  <span className="badge mono">{src.originFamilyId}</span>
                  {src.derivedFromSourceId && (
                    <span className="badge badge-warning">Derived from {src.derivedFromSourceId}</span>
                  )}
                </div>

                <dl className="small" style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.2rem 0.6rem' }}>
                  <dt className="muted">Created:</dt>
                  <dd className="mono" style={{ margin: 0 }}>{formatTemporalExtent(src.creationExtent)}</dd>
                  <dt className="muted">About:</dt>
                  <dd className="mono" style={{ margin: 0 }}>{formatTemporalExtent(src.subjectExtent)}</dd>
                  <dt className="muted">Collection:</dt>
                  <dd style={{ margin: 0 }}>{src.collection} (<span className="mono">{src.catalogueId}</span>)</dd>
                  <dt className="muted">Purpose:</dt>
                  <dd style={{ margin: 0 }}>{src.documentedPurpose}</dd>
                </dl>

                <p className="small muted" style={{ margin: 0 }}>
                  <strong>Scope limit:</strong> {src.limitations}
                </p>

                {src.fragments.map((frag) => {
                  const isBookmarked = bookmarkSet.has(frag.id);
                  return (
                    <div
                      key={frag.id}
                      style={{
                        background: isBookmarked ? 'var(--teal-bg)' : 'var(--neutral)',
                        border: `1px solid ${isBookmarked ? 'var(--teal-border)' : 'var(--border)'}`,
                        borderRadius: '4px',
                        padding: '0.6rem 0.7rem',
                      }}
                    >
                      <div className="btn-row" style={{ justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                        <span className="mono small" style={{ fontWeight: 700 }}>{frag.id}</span>
                        <span className="badge">{frag.representation}</span>
                      </div>
                      <p className="small" style={{ margin: '0 0 0.35rem' }}>{frag.text}</p>
                      <p className="muted" style={{ fontSize: '0.76rem', margin: '0 0 0.45rem' }}>
                        {frag.attribution}
                      </p>
                      <div className="btn-row">
                        <button
                          type="button"
                          className={`btn btn-sm ${isBookmarked ? 'btn-teal' : ''}`}
                          onClick={() => onToggleBookmark(frag.id)}
                        >
                          {isBookmarked ? '★ Bookmarked' : '☆ Bookmark'}
                        </button>
                        {onInsertFragment && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => onInsertFragment(frag.id)}
                          >
                            + {insertLabel}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {safeUrl && (
                  <p className="small" style={{ margin: 0 }}>
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--ink)', textDecoration: 'underline' }}
                    >
                      External catalogue record (opens new tab)
                    </a>
                  </p>
                )}
              </div>
            </details>
          );
        })}
      </div>
    </aside>
  );
}
