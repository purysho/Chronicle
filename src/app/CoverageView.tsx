import type { Pack } from '../core/types.ts';
import { APP_VERSION } from '../config/release.ts';
import { ReviewStateBadge } from './components/Badges.tsx';

interface CoverageViewProps {
  packs: Pack[];
}

export function CoverageView({ packs }: CoverageViewProps) {
  const allRules = packs.flatMap((pack) =>
    pack.diagnosticRules.map((rule) => ({ packId: pack.id, packTitle: pack.title, rule }))
  );

  return (
    <div className="stack-lg">
      <section className="card-header" style={{ borderBottom: '2px solid var(--ink)', paddingBottom: '0.85rem' }}>
        <div>
          <h1>Coverage manifest &amp; limitations</h1>
          <p className="muted" style={{ marginBottom: 0 }}>
            Chronicle <code>v{APP_VERSION}</code> · Free, local-first, zero external APIs or remote fonts
          </p>
        </div>
        <span className="badge badge-accent">Technical preview — independent review pending</span>
      </section>

      <section className="card stack-sm">
        <h2>Module coverage &amp; declared engine limits</h2>
        <p className="small" style={{ margin: 0 }}>
          Chronicle integrates five modules — <strong>Chronicle</strong> (temporal intervals &amp; DAG order),{' '}
          <strong>Atlas</strong> (typed relationships with anti-inference routing), <strong>Lens</strong> (provenance &amp;
          origin-family corroboration), <strong>Contrast</strong> (declared-dimension comparison), and{' '}
          <strong>Argument</strong> (structural checks only) — over one canonical pack schema.
        </p>
        <ul className="small" style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: 1.7 }}>
          <li>
            <strong>No year zero:</strong> BCE/CE arithmetic rejects year <code>0</code> and marks uncertain or overlapping
            extents as <code>may-overlap</code> or <code>unknown</code> rather than guessing order.
          </li>
          <li>
            <strong>Anti-inference in Atlas:</strong> Unencoded plausible historical claims are routed to{' '}
            <code>teacher-review</code>, never falsely rejected as wrong.
          </li>
          <li>
            <strong>No automated essay grading:</strong> Argument checks inspect structure, evidence references, and
            shared origin families only; historical judgement stays with the teacher.
          </li>
          <li>
            <strong>Candidate-only diagnosis:</strong> Diagnostic rules record observable patterns and optional,
            skippable discriminating probes — never permanent student labels.
          </li>
        </ul>
      </section>

      <section className="card stack-md">
        <div>
          <h2>Loaded content packs ({packs.length})</h2>
          <p className="small muted" style={{ marginBottom: 0 }}>
            Curriculum discovery mappings, archival scope, and review status for each pack available in this browser.
          </p>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Pack</th>
                <th>Objectives &amp; framework notes</th>
                <th>Scope &amp; source manifest</th>
                <th>Review status</th>
              </tr>
            </thead>
            <tbody>
              {packs.map((pack) => (
                <tr key={pack.id}>
                  <td>
                    <strong>{pack.title}</strong>
                    <div className="small muted">
                      <code>{pack.id}</code> · {pack.periodLabel} · {pack.ageBand}
                    </div>
                  </td>
                  <td className="small">
                    <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                      {pack.objectives.map((obj) => (
                        <li key={obj.id}>
                          <strong>{obj.skill}</strong> ({obj.stage}): {obj.frameworkNote}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="small muted">
                    <div>{pack.scope}</div>
                    <div style={{ marginTop: '0.25rem' }}>{pack.sourceManifestNote}</div>
                  </td>
                  <td>
                    <ReviewStateBadge state={pack.reviewState} />
                    <div className="small muted" style={{ marginTop: '0.25rem' }}>
                      {pack.events.length} events · {pack.sources.length} sources · {pack.diagnosticRules.length} rules
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card stack-md">
        <div>
          <h2>Diagnostic rule inventory ({allRules.length} loaded rules)</h2>
          <p className="small muted" style={{ marginBottom: 0 }}>
            Data-only rules from active packs. Each rule is scoped to specific task kinds and remains candidate-only
            until explored with the student via an optional probe.
          </p>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Task kinds</th>
                <th>Candidate pattern</th>
                <th>Optional probe</th>
                <th>Review state</th>
              </tr>
            </thead>
            <tbody>
              {allRules.map(({ packId, rule }) => (
                <tr key={`${packId}:${rule.id}`}>
                  <td>
                    <code>{rule.code}</code>
                    <div className="small muted">{packId}</div>
                  </td>
                  <td className="small">{rule.taskKinds.join(', ')}</td>
                  <td className="small">{rule.candidate}</td>
                  <td className="small muted">{rule.probe ? rule.probe.question : '—'}</td>
                  <td>
                    <ReviewStateBadge state={rule.reviewState} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
