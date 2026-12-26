import { useState } from 'react';
import { computePackHash, validatePack } from '../content/compiler.ts';
import { makeUniqueId, slugify } from '../core/limits.ts';
import { downloadPackJson } from '../export/artifacts.ts';
import type { Pack, ValidationIssue } from '../core/types.ts';

interface PackAuthorProps {
  onAddPrivatePack: (pack: Pack) => void;
}

/**
 * Streamlined Private Pack Author (CH-F25 / §2.3):
 * Allows teachers to create an unreviewed private enquiry pack without writing code.
 * Official packs remain immutable; custom packs stay labelled "Private draft (unreviewed)".
 */
export function PackAuthor({ onAddPrivatePack }: PackAuthorProps) {
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [periodLabel, setPeriodLabel] = useState('e.g. 1760–1850 CE');
  const [eventALabel, setEventALabel] = useState('');
  const [eventAYear, setEventAYear] = useState('1760');
  const [eventAEra, setEventAEra] = useState<'CE' | 'BCE'>('CE');
  const [eventBLabel, setEventBLabel] = useState('');
  const [eventBYear, setEventBYear] = useState('1833');
  const [eventBEra, setEventBEra] = useState<'CE' | 'BCE'>('CE');
  const [sourceTitle, setSourceTitle] = useState('');
  const [sourceSummary, setSourceSummary] = useState('');
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [savedPack, setSavedPack] = useState<Pack | null>(null);

  function buildAndValidate(): Pack | null {
    const idSlug = `ch.private.${slugify(title || 'topic')}`;
    const yA = Number(eventAYear);
    const yB = Number(eventBYear);
    const srcId = `${idSlug}.s1`;
    const fragId = `${srcId}.f1`;
    const evAId = `${idSlug}.e1`;
    const evBId = `${idSlug}.e2`;
    const actChronoId = `${idSlug}.a-chrono`;
    const actArgId = `${idSlug}.a-arg`;

    const draftPack: Pack = {
      kind: 'chronicle.pack',
      schemaVersion: 1,
      id: idSlug,
      revision: '0.1.0-private',
      language: 'en-GB',
      title: title.trim() || 'Untitled private topic',
      subtitle: question.trim() || 'Enquiry question',
      periodLabel,
      ageBand: 'Teacher-specified',
      scope: 'Private unreviewed teacher-authored enquiry.',
      reviewState: 'draft',
      sourceManifestNote: 'Private teacher-authored material. Not independently reviewed or cleared for public redistribution.',
      objectives: [
        {
          id: `${idSlug}.obj1`,
          skill: 'chronology',
          stage: 'Custom',
          action: 'Order dated events and cite source context.',
          frameworkNote: 'Private draft.',
        },
      ],
      events: [
        {
          id: evAId,
          label: eventALabel.trim() || 'Event A',
          summary: 'Teacher-entered event summary.',
          extent: {
            kind: 'known',
            earliest: { era: eventAEra, year: Number.isInteger(yA) ? yA : 0 },
            latest: { era: eventAEra, year: Number.isInteger(yA) ? yA : 0 },
            precision: 'year',
            approximate: false,
            extentMeaning: 'occurrence',
          },
          entityIds: [],
          placeIds: [],
          claimIds: [],
          evidenceRefs: [{ packId: idSlug, packRevision: '0.1.0-private', sourceId: srcId, fragmentId: fragId }],
          tags: ['private'],
        },
        {
          id: evBId,
          label: eventBLabel.trim() || 'Event B',
          summary: 'Teacher-entered event summary.',
          extent: {
            kind: 'known',
            earliest: { era: eventBEra, year: Number.isInteger(yB) ? yB : 0 },
            latest: { era: eventBEra, year: Number.isInteger(yB) ? yB : 0 },
            precision: 'year',
            approximate: false,
            extentMeaning: 'occurrence',
          },
          entityIds: [],
          placeIds: [],
          claimIds: [],
          evidenceRefs: [{ packId: idSlug, packRevision: '0.1.0-private', sourceId: srcId, fragmentId: fragId }],
          tags: ['private'],
        },
      ],
      entities: [],
      places: [],
      sources: [
        {
          id: srcId,
          title: sourceTitle.trim() || 'Teacher summary source',
          creator: 'Teacher author',
          creationExtent: { kind: 'known', earliest: { era: 'CE', year: 2026 }, latest: { era: 'CE', year: 2026 }, precision: 'year', approximate: false, extentMeaning: 'occurrence' },
          subjectExtent: { kind: 'unknown', note: 'Set by teacher' },
          sourceType: 'Private author summary',
          relativeStatus: 'secondary',
          documentedAudience: 'Classroom students',
          documentedPurpose: 'Provide private classroom evidence summary',
          collection: 'Teacher local pack',
          catalogueId: makeUniqueId('priv'),
          originFamilyId: `fam.${idSlug}`,
          rightsStatus: 'teacher-private',
          licenceNote: 'Private classroom use only — verify redistribution rights before sharing publicly.',
          limitations: 'Unreviewed draft summary.',
          fragments: [
            {
              id: fragId,
              sourceId: srcId,
              representation: 'author-summary',
              locator: 'Teacher entry',
              text: sourceSummary.trim() || 'Enter a lawful source summary or excerpt here.',
              accessibleEquivalent: sourceSummary.trim() || 'Teacher source summary.',
              attribution: 'Teacher-authored private pack.',
              isAdaptation: true,
            },
          ],
        },
      ],
      claims: [],
      relationships: [],
      enquiries: [
        {
          id: `${idSlug}.q01`,
          title: title.trim() || 'Untitled private enquiry',
          question: question.trim() || 'What changed over this period and why?',
          contextSummary: 'Private teacher-authored draft enquiry.',
          ageBand: 'Teacher-specified',
          durationMinutes: 25,
          activityIds: [actChronoId, actArgId],
          sourceIds: [srcId],
          contentNotice: 'Private unreviewed draft created locally in this browser.',
          teacherGuide: 'Review dates, sources, and alternative answers before sharing with students.',
          exampleNote: 'No official review attached.',
          glossary: [],
          rubric: [
            {
              id: `${idSlug}.rub1`,
              label: 'Evidence & reasoning',
              description: 'Uses cited evidence to support the claim.',
              levels: [
                { label: 'Emerging', descriptor: 'Unsubstantiated claim.' },
                { label: 'Developing', descriptor: 'Mentions evidence briefly.' },
                { label: 'Secure', descriptor: 'Links claim and evidence clearly.' },
                { label: 'Strong', descriptor: 'Weighs limits and alternatives.' },
              ],
            },
          ],
        },
      ],
      activities: [
        {
          id: actChronoId,
          title: '1. Order events chronologically',
          kind: 'chronology-order',
          prompt: 'Sequence these events from earliest to latest.',
          scope: 'Teacher-authored sequence',
          durationMinutes: 8,
          skills: ['chronology'],
          scaffoldHints: {
            guided: 'Check the era (BCE/CE) and year of each event.',
            'partially-structured': 'Compare earliest and latest bounds.',
            independent: 'Order using evidence.',
          },
          config: {
            kind: 'chronology-order',
            eventIds: [evBId, evAId],
            requiredPrecedence: [],
            overlapNotes: [],
          },
          teacherNote: 'Check BCE/CE ordering if crossing eras.',
        },
        {
          id: actArgId,
          title: '2. Build an argument',
          kind: 'argument-builder',
          prompt: 'Answer the enquiry question using the source fragment and address a limitation.',
          scope: 'Teacher review only',
          durationMinutes: 15,
          skills: ['argument'],
          scaffoldHints: {
            guided: 'State a claim, attach the fragment, and explain why it matters.',
            'partially-structured': 'Include reasoning and one limitation.',
            independent: 'Write an evidence-linked argument.',
          },
          config: {
            kind: 'argument-builder',
            enquiryClaimPrompt: question.trim() || 'Answer the enquiry question...',
            requiredMinEvidence: 1,
            requireReasoning: true,
            requireCounterpoint: true,
            sentenceFrames: {
              claim: 'My claim is...',
              evidence: 'The source shows...',
              reasoning: 'This supports my claim because...',
              counterpoint: 'A limitation is...',
            },
            alternativeInterpretations: [],
          },
          teacherNote: 'Human rubric review only.',
        },
      ],
      diagnosticRules: [],
      reviews: [],
    };

    const res = validatePack(draftPack);
    if (!res.ok) {
      setIssues(res.error);
      setSavedPack(null);
      return null;
    }

    const withHash = { ...res.value, packHash: computePackHash(res.value) };
    setIssues([]);
    setSavedPack(withHash);
    return withHash;
  }

  return (
    <div className="stack-lg">
      <section className="card-header" style={{ borderBottom: '2px solid var(--ink)', paddingBottom: '0.85rem' }}>
        <div>
          <h1>Private Pack Author</h1>
          <p className="muted" style={{ marginBottom: 0 }}>
            Create a private, unreviewed enquiry template without writing code. Official reviewed packs remain immutable; validation rejects invalid dates (like year 0) and broken references.
          </p>
        </div>
        <span className="badge">Unreviewed private draft</span>
      </section>

      <div className="card stack-md">
        <div className="grid-2">
          <div className="field">
            <label htmlFor="auth-title">Topic title</label>
            <input id="auth-title" type="text" placeholder="e.g. Industrialisation in Britain" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="auth-period">Period label</label>
            <input id="auth-period" type="text" value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="auth-q">Enquiry question</label>
          <input id="auth-q" type="text" placeholder="e.g. How did industrial change affect different groups?" value={question} onChange={(e) => setQuestion(e.target.value)} />
        </div>

        <div className="grid-2">
          <div className="card-tint stack-sm">
            <h3>Event A</h3>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="auth-ea-label">Event label</label>
              <input id="auth-ea-label" type="text" placeholder="e.g. Spinning jenny developed" value={eventALabel} onChange={(e) => setEventALabel(e.target.value)} />
            </div>
            <div className="grid-2">
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="auth-ea-year">Year (integer ≥ 1, no year 0)</label>
                <input id="auth-ea-year" type="number" value={eventAYear} onChange={(e) => setEventAYear(e.target.value)} />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="auth-ea-era">Era</label>
                <select id="auth-ea-era" value={eventAEra} onChange={(e) => setEventAEra(e.target.value as 'CE' | 'BCE')}>
                  <option value="CE">CE</option>
                  <option value="BCE">BCE</option>
                </select>
              </div>
            </div>
          </div>

          <div className="card-tint stack-sm">
            <h3>Event B</h3>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="auth-eb-label">Event label</label>
              <input id="auth-eb-label" type="text" placeholder="e.g. Factory Act 1833" value={eventBLabel} onChange={(e) => setEventBLabel(e.target.value)} />
            </div>
            <div className="grid-2">
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="auth-eb-year">Year (integer ≥ 1, no year 0)</label>
                <input id="auth-eb-year" type="number" value={eventBYear} onChange={(e) => setEventBYear(e.target.value)} />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="auth-eb-era">Era</label>
                <select id="auth-eb-era" value={eventBEra} onChange={(e) => setEventBEra(e.target.value as 'CE' | 'BCE')}>
                  <option value="CE">CE</option>
                  <option value="BCE">BCE</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="auth-src-title">Source title</label>
            <input id="auth-src-title" type="text" placeholder="e.g. Factory inspector summary" value={sourceTitle} onChange={(e) => setSourceTitle(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="auth-src-text">Original summary / rights-cleared excerpt</label>
            <textarea id="auth-src-text" placeholder="Keep text lawful and attributed…" value={sourceSummary} onChange={(e) => setSourceSummary(e.target.value)} />
          </div>
        </div>

        {issues.length > 0 && (
          <div className="callout callout-warning stack-sm" role="alert">
            <strong>Validation failed (fail-closed):</strong>
            <ul style={{ margin: '0.25rem 0 0 1.2rem' }}>
              {issues.map((iss, i) => (
                <li key={i} className="small"><span className="mono">{iss.code}</span>: {iss.message}</li>
              ))}
            </ul>
          </div>
        )}

        {savedPack && (
          <div className="callout callout-teal" role="status">
            <strong>Validated private pack:</strong> {savedPack.title} (<span className="mono">{savedPack.packHash?.slice(0, 12)}</span>)
          </div>
        )}

        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const p = buildAndValidate();
              if (p) onAddPrivatePack(p);
            }}
          >
            Validate &amp; add to catalogue
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              const p = savedPack ?? buildAndValidate();
              if (p) downloadPackJson(p);
            }}
          >
            Export pack JSON
          </button>
        </div>
      </div>
    </div>
  );
}
