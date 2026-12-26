import { formatTemporalExtent, toOrderCoord } from '../../core/temporal.ts';
import type { CheckStatus, HistoricalEvent, ReviewState } from '../../core/types.ts';

export function CheckStatusBadge({ status }: { status: CheckStatus }) {
  switch (status) {
    case 'supported':
      return <span className="badge badge-teal">✓ Supported</span>;
    case 'contradicted':
      return <span className="badge badge-warning">! Conflict</span>;
    case 'ambiguous':
      return <span className="badge badge-accent">~ Ambiguous / overlap</span>;
    case 'insufficient':
      return <span className="badge">○ Insufficient</span>;
    case 'structural-only':
      return <span className="badge badge-ink">□ Structure check</span>;
    case 'teacher-review':
      return <span className="badge badge-accent">✎ Teacher review</span>;
    case 'invalid-input':
      return <span className="badge badge-warning">× Invalid input</span>;
    default:
      return <span className="badge">{status}</span>;
  }
}

export function ReviewStateBadge({ state }: { state: ReviewState }) {
  switch (state) {
    case 'reviewed':
      return <span className="badge badge-teal">Reviewed</span>;
    case 'technical-preview':
      return <span className="badge badge-accent">Technical preview (draft)</span>;
    case 'draft':
      return <span className="badge">Private draft (unreviewed)</span>;
    case 'revoked':
      return <span className="badge badge-warning">Withdrawn / revoked</span>;
  }
}

/**
 * Accessible horizontal timeline visualization (CH-F05 / §8.1).
 * Pairs visual range bars with explicit text dates and extentMeaning labels.
 */
export function AccessibleTimeline({ events }: { events: HistoricalEvent[] }) {
  const known = events.filter((e) => e.extent.kind === 'known');
  if (known.length === 0) {
    return <p className="muted small">No dated events available in this view.</p>;
  }

  let minCoord = Infinity;
  let maxCoord = -Infinity;
  for (const ev of known) {
    if (ev.extent.kind !== 'known') continue;
    minCoord = Math.min(minCoord, toOrderCoord(ev.extent.earliest));
    maxCoord = Math.max(maxCoord, toOrderCoord(ev.extent.latest));
  }
  const span = Math.max(1, maxCoord - minCoord);
  const pad = Math.max(1, Math.round(span * 0.04));
  const axisMin = minCoord - pad;
  const axisSpan = span + pad * 2;

  return (
    <div className="timeline-visual" role="region" aria-label="Historical timeline overview">
      {events.map((ev) => {
        if (ev.extent.kind === 'unknown') {
          return (
            <div key={ev.id} className="timeline-row">
              <div>
                <div className="small" style={{ fontWeight: 600 }}>{ev.label}</div>
                <div className="mono muted" style={{ fontSize: '0.76rem' }}>Date unknown</div>
              </div>
              <div className="small muted" style={{ paddingLeft: '0.5rem' }}>
                Extent unplaced ({ev.extent.note || 'insufficient dating evidence'})
              </div>
            </div>
          );
        }
        const s = toOrderCoord(ev.extent.earliest);
        const e = toOrderCoord(ev.extent.latest);
        const leftPct = ((s - axisMin) / axisSpan) * 100;
        const widthPct = Math.max(2, ((e - s) / axisSpan) * 100);
        const barClass =
          ev.extent.approximate
            ? 'timeline-bar approx'
            : ev.extent.extentMeaning === 'duration'
              ? 'timeline-bar duration'
              : 'timeline-bar';

        return (
          <div key={ev.id} className="timeline-row">
            <div>
              <div className="small" style={{ fontWeight: 600 }}>{ev.label}</div>
              <div className="mono muted" style={{ fontSize: '0.76rem' }}>
                {formatTemporalExtent(ev.extent)}
                {ev.extent.extentMeaning === 'duration' ? ' · duration' : ''}
              </div>
            </div>
            <div
              className="timeline-track"
              aria-label={`${ev.label}: ${formatTemporalExtent(ev.extent)}`}
            >
              <div
                className={barClass}
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                title={`${ev.label} (${formatTemporalExtent(ev.extent)})`}
              />
            </div>
          </div>
        );
      })}
      <div className="timeline-axis" aria-hidden="true">
        <span>{axisMin >= 1 ? `${axisMin} CE` : `${1 - axisMin} BCE`}</span>
        <span>{axisMin + axisSpan >= 1 ? `${axisMin + axisSpan} CE` : `${1 - (axisMin + axisSpan)} BCE`}</span>
      </div>
      <div className="btn-row small muted" style={{ marginTop: '0.5rem' }}>
        <span><strong style={{ color: 'var(--ink)' }}>■</strong> Occurrence</span>
        <span><strong style={{ color: 'var(--teal)' }}>■</strong> Duration range</span>
        <span><strong style={{ color: 'var(--accent-ink)' }}>■</strong> Approximate / uncertain</span>
      </div>
    </div>
  );
}
