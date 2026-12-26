import { useState } from 'react';
import { formatTemporalExtent } from '../core/temporal.ts';
import type { FrozenAssignment } from '../core/types.ts';

interface ClassroomModeProps {
  assignment: FrozenAssignment;
  onExit: () => void;
}

/**
 * Classroom / Projector Mode (CH-F21 / §4.1):
 * - Single task/context card at a time
 * - Large high-contrast text
 * - Manual reveal button for scaffold/context notes
 * - Zero private student work displayed by default
 */
export function ClassroomMode({ assignment, onExit }: ClassroomModeProps) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const activity = assignment.activities[index] ?? assignment.activities[0];

  function go(nextIdx: number) {
    setIndex(nextIdx);
    setRevealed(false);
  }

  return (
    <div className="stack-md">
      <div className="btn-row no-print" style={{ justifyContent: 'space-between' }}>
        <span className="badge badge-ink">Classroom Projector Mode — No student data displayed</span>
        <div className="btn-row">
          <span className="mono small muted">Task {index + 1} of {assignment.activities.length}</span>
          <button type="button" className="btn btn-sm" onClick={onExit}>Exit projector mode</button>
        </div>
      </div>

      <section className="classroom-stage stack-md" aria-live="polite">
        <div className="small muted mono">
          {assignment.enquiry.title} · {assignment.enquiry.question}
        </div>
        <h2>{activity.title}</h2>
        <p style={{ maxWidth: '62ch' }}>{activity.prompt}</p>

        {activity.config.kind === 'chronology-order' && (
          <div className="grid-2" style={{ gap: '0.75rem' }}>
            {activity.config.eventIds.map((eid) => {
              const ev = assignment.events.find((e) => e.id === eid);
              if (!ev) return null;
              return (
                <div key={eid} className="card-tint" style={{ fontSize: '0.95rem' }}>
                  <strong>{ev.label}</strong>
                  {revealed && (
                    <div className="mono small" style={{ color: 'var(--teal)', marginTop: '0.25rem' }}>
                      {formatTemporalExtent(ev.extent)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="btn-row no-print" style={{ paddingTop: '0.5rem' }}>
          <button
            type="button"
            className={`btn ${revealed ? 'btn-teal' : 'btn-primary'}`}
            onClick={() => setRevealed((r) => !r)}
          >
            {revealed ? 'Hide scaffold / key hint' : 'Reveal scaffold / key hint'}
          </button>
          <button
            type="button"
            className="btn"
            disabled={index === 0}
            onClick={() => go(index - 1)}
          >
            ← Previous
          </button>
          <button
            type="button"
            className="btn"
            disabled={index >= assignment.activities.length - 1}
            onClick={() => go(index + 1)}
          >
            Next →
          </button>
        </div>

        {revealed && (
          <div className="callout callout-teal" style={{ fontSize: '1rem' }}>
            <strong>Revealed guidance:</strong> {activity.scaffoldHints.guided}
            {activity.teacherNote && (
              <div className="small" style={{ marginTop: '0.4rem' }}>
                <strong>Discussion prompt:</strong> {activity.teacherNote}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
