/**
 * Deterministic printable review pack for the bundled preview packs.
 * Rendered by scripts/build-review-pack.mjs into docs/review/preview-review-pack.html
 * and checked for freshness by tests/review-pack.test.ts.
 *
 * No timestamps, no randomness, no scripts, no external fonts or images:
 * the same content always produces byte-identical HTML.
 */
import { hashCanonicalSync } from '../core/hash.ts';
import type { DiagnosticRule, EnquiryRecord, Pack, ReviewRecord, SourceRecord } from '../core/types.ts';

export interface ReviewPackOptions {
  packs: Pack[];
  appVersion: string;
}

const esc = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const REVIEW_STATE_TEXT: Record<Pack['reviewState'], string> = {
  draft: 'Private draft (unreviewed)',
  'technical-preview': 'Technical preview (draft) — review pending',
  reviewed: 'Reviewed',
  revoked: 'Revoked / withdrawn',
};

const RIGHTS_LABELS: Record<SourceRecord['rightsStatus'], string> = {
  'cleared-original': 'cleared-original',
  'cleared-open-licence': 'cleared-open-licence',
  'public-domain-verified': 'public-domain-verified',
  'teacher-private': 'teacher-private',
  'unresolved-for-reproduction': 'UNRESOLVED for reproduction',
};

const PROBE_EFFECT_LABELS: Record<string, string> = {
  'supports-pattern': 'supports pattern',
  disconfirms: 'disconfirms',
  ambiguous: 'ambiguous',
};

const DECISION_LABELS: Record<ReviewRecord['decision'], string> = {
  pending: 'pending',
  'approved-preview': 'approved preview only',
  approved: 'approved',
  rejected: 'rejected',
};

/** 16-hex content fingerprint embedded in the HTML so drift is visible at a glance. */
export function reviewPackFingerprint(packs: Pack[], appVersion: string): string {
  return hashCanonicalSync({ appVersion, packs }).slice(0, 16);
}

function probeCell(rule: DiagnosticRule): string {
  if (!rule.probe) return '<span class="muted">No probe defined</span>';
  const options = rule.probe.options
    .map(
      (o) =>
        `<li>${esc(o.label)} <span class="tag ${o.effect === 'supports-pattern' ? 'tag-amber' : o.effect === 'disconfirms' ? 'tag-teal' : 'tag-ghost'}">${esc(PROBE_EFFECT_LABELS[o.effect] ?? o.effect)}</span></li>`,
    )
    .join('');
  return `<strong>${esc(rule.probe.question)}</strong><ul class="probe">${options}</ul><span class="small muted">Optional and skippable · max ${esc(rule.maxProbes)} probe(s) · max ${esc(rule.maxGuidedAttempts)} guided attempt(s)</span>`;
}

function enquirySection(enquiry: EnquiryRecord, pack: Pack): string {
  const activities = pack.activities.filter((a) => enquiry.activityIds.includes(a.id));
  const activityRows = activities
    .map(
      (a) =>
        `<tr><td><code>${esc(a.id)}</code></td><td><strong>${esc(a.title)}</strong><br><span class="small muted">${esc(a.prompt)}</span></td><td class="nowrap">${esc(a.kind)}</td><td class="nowrap">${esc(a.durationMinutes)} min</td><td>${a.skills.map((s) => `<span class="tag tag-ghost">${esc(s)}</span>`).join(' ')}</td><td>${a.probeRef ? `<code>${esc(a.probeRef)}</code>` : '<span class="muted">—</span>'}</td></tr>`,
    )
    .join('\n            ');
  const glossary = enquiry.glossary.length
    ? `<p class="small"><strong>Glossary:</strong> ${enquiry.glossary.map((g) => `<em>${esc(g.term)}</em> — ${esc(g.definition)}`).join(' · ')}</p>`
    : '';
  const notice = enquiry.contentNotice
    ? `<div class="callout callout-warn">${esc(enquiry.contentNotice)}</div>`
    : '';
  return `
      <article class="rule" id="${esc(enquiry.id)}">
        <div class="rule-head">
          <div class="rule-title"><h3>${esc(enquiry.id)} · ${esc(enquiry.title)}</h3></div>
          <span class="tag tag-warn">${esc(enquiry.ageBand)} · ${esc(enquiry.durationMinutes)} min</span>
        </div>
        <p class="claim"><span class="lbl">Enquiry question</span>${esc(enquiry.question)}</p>
        <p class="student"><span class="lbl">Context summary</span>${esc(enquiry.contextSummary)}</p>
        ${notice}
        <p class="small"><strong>Teacher guide:</strong> ${esc(enquiry.teacherGuide)}</p>
        <p class="small"><strong>Example of a strong response:</strong> ${esc(enquiry.exampleNote)}</p>
        ${glossary}
        <h4>Activities (${activities.length})</h4>
        <table>
          <thead><tr><th>ID</th><th>Title &amp; prompt</th><th>Module</th><th>Duration</th><th>Skills</th><th>Probe</th></tr></thead>
          <tbody>
            ${activityRows}
          </tbody>
        </table>
        <h4>Rubric criteria (teacher-reviewed, never auto-graded)</h4>
        <table>
          <thead><tr><th>Criterion</th><th>Description</th><th>Levels</th></tr></thead>
          <tbody>
            ${enquiry.rubric
              .map(
                (c) =>
                  `<tr><td><strong>${esc(c.label)}</strong></td><td>${esc(c.description)}</td><td class="small">${c.levels.map((l) => `<strong>${esc(l.label)}:</strong> ${esc(l.descriptor)}`).join('<br>')}</td></tr>`,
              )
              .join('\n            ')}
          </tbody>
        </table>
      </article>`;
}

function packSection(pack: Pack, packNo: number): string {
  const ruleRows = pack.diagnosticRules
    .map(
      (r) =>
        `<tr><td><code>${esc(r.code)}</code><br><span class="small muted">${esc(r.id)} · rev ${esc(r.revision)}</span></td><td class="nowrap">${esc(REVIEW_STATE_TEXT[r.reviewState])}</td><td>${esc(r.candidate)}<br><span class="small muted">Alternatives: ${r.alternatives.map((a) => esc(a)).join('; ') || '—'}</span></td><td class="small">${r.taskKinds.map((k) => `<code>${esc(k)}</code>`).join(' ')}<br>Signals: ${r.observationCodes.map((c) => `<code>${esc(c)}</code>`).join(' ')}</td><td>${probeCell(r)}</td><td class="small">${esc(r.scaffoldGuidance)}<br><br><strong>Transfer hint:</strong> ${esc(r.transferHint)}</td></tr>`,
    )
    .join('\n            ');

  const sourceRows = pack.sources
    .map(
      (s) =>
        `<tr><td><code>${esc(s.id)}</code></td><td><strong>${esc(s.title)}</strong><br><span class="small muted">${esc(s.creator)} · ${esc(s.sourceType)} · ${esc(s.relativeStatus)}</span></td><td class="small">${esc(s.collection)}<br><code>${esc(s.catalogueId)}</code><br><span class="muted">${s.url ? esc(s.url) : 'no URL cited'}</span></td><td class="small"><code>${esc(s.originFamilyId)}</code>${s.derivedFromSourceId ? `<br>derived from <code>${esc(s.derivedFromSourceId)}</code> (${esc(s.derivationKind ?? 'unspecified')})` : ''}</td><td class="small"><span class="tag ${s.rightsStatus === 'unresolved-for-reproduction' ? 'tag-danger' : s.rightsStatus === 'cleared-original' ? 'tag-teal' : 'tag-amber'}">${esc(RIGHTS_LABELS[s.rightsStatus] ?? s.rightsStatus)}</span><br>${esc(s.licenceNote)}</td><td class="small">${esc(s.limitations)}</td></tr>`,
    )
    .join('\n            ');

  const claimRows = pack.claims
    .map(
      (c) =>
        `<tr><td><code>${esc(c.id)}</code></td><td>${esc(c.proposition)}</td><td class="nowrap">${esc(c.epistemicKind)}</td><td class="small">${esc(c.scope)}</td><td class="small">${esc(c.limitations)}${c.alternativeInterpretations?.length ? `<br><em>Alternatives:</em> ${c.alternativeInterpretations.map((a) => esc(a)).join('; ')}` : ''}</td></tr>`,
    )
    .join('\n            ');

  const reviewRows = pack.reviews.length
    ? pack.reviews
        .map(
          (r) =>
            `<tr><td>${esc(r.role)}</td><td>${esc(r.reviewer)}</td><td class="nowrap">${esc(r.date)}</td><td>${esc(DECISION_LABELS[r.decision] ?? r.decision)}</td><td class="small">${esc(r.scope)}</td><td class="small">${esc(r.notes)}</td></tr>`,
        )
        .join('\n            ')
    : '<tr><td colspan="6" class="muted">No review records yet.</td></tr>';

  return `
    <section id="${esc(pack.id)}">
      <div class="pack-head">
        <span class="rule-no">${String(packNo).padStart(2, '0')}</span>
        <div>
          <h2>${esc(pack.id)} · ${esc(pack.title)}</h2>
          <p class="muted" style="margin:4px 0 0">${esc(pack.subtitle)} · ${esc(pack.periodLabel)} · ${esc(pack.ageBand)} · rev <code>${esc(pack.revision)}</code> · pack hash <code>${esc(pack.packHash ?? 'unhashed')}</code></p>
        </div>
        <span class="tag tag-warn">${esc(REVIEW_STATE_TEXT[pack.reviewState])}</span>
      </div>
      <dl class="kv">
        <dt>Declared scope</dt><dd>${esc(pack.scope)}</dd>
        <dt>Source manifest note</dt><dd>${esc(pack.sourceManifestNote)}</dd>
        <dt>Language</dt><dd>${esc(pack.language)}</dd>
        <dt>Contents</dt><dd>${pack.enquiries.length} enquiries · ${pack.activities.length} activities · ${pack.sources.length} sources · ${pack.claims.length} claims · ${pack.events.length} events · ${pack.entities.length} entities · ${pack.places.length} places · ${pack.relationships.length} relationships · ${pack.diagnosticRules.length} diagnostic rules</dd>
      </dl>

      <h3>Review records in the pack manifest</h3>
      <table>
        <thead><tr><th>Role</th><th>Reviewer</th><th>Date</th><th>Decision</th><th>Scope</th><th>Notes</th></tr></thead>
        <tbody>
            ${reviewRows}
        </tbody>
      </table>

      <h3>Objectives</h3>
      <table>
        <thead><tr><th>ID</th><th>Skill</th><th>Stage</th><th>Action</th><th>Framework note</th></tr></thead>
        <tbody>
          ${pack.objectives
            .map(
              (o) =>
                `<tr><td><code>${esc(o.id)}</code></td><td class="nowrap">${esc(o.skill)}</td><td>${esc(o.stage)}</td><td>${esc(o.action)}</td><td class="small">${esc(o.frameworkNote)}</td></tr>`,
            )
            .join('\n          ')}
        </tbody>
      </table>

      <h3>Diagnostic rules (data only — candidate observations, never permanent labels)</h3>
      <table>
        <thead><tr><th>Rule</th><th>Review state</th><th>Candidate pattern &amp; alternatives</th><th>Task kinds &amp; observation signals</th><th>Optional probe</th><th>Scaffold guidance &amp; transfer hint</th></tr></thead>
        <tbody>
            ${ruleRows || '<tr><td colspan="6" class="muted">No diagnostic rules in this pack.</td></tr>'}
        </tbody>
      </table>

      <h3>Sources, rights status &amp; origin families</h3>
      <table>
        <thead><tr><th>ID</th><th>Source</th><th>Collection &amp; catalogue ID</th><th>Origin family</th><th>Rights status &amp; licence note</th><th>Declared limitations</th></tr></thead>
        <tbody>
            ${sourceRows}
        </tbody>
      </table>

      <h3>Claims and limitations</h3>
      <table>
        <thead><tr><th>ID</th><th>Proposition</th><th>Epistemic kind</th><th>Scope</th><th>Limitations &amp; alternative interpretations</th></tr></thead>
        <tbody>
            ${claimRows}
        </tbody>
      </table>

      <h3>Enquiries</h3>${pack.enquiries.map((e) => enquirySection(e, pack)).join('')}
    </section>`;
}

const STYLE = `
  :root { --navy:#173047; --paper:#FFFFFF; --cream:#FAF8F3; --teal:#14675F; --teal-soft:#E4F0EE; --warn:#843E36; --warn-soft:#F8E9E6; --amber:#D6A34A; --amber-soft:#FBF1D9; --amber-ink:#6B4A10; --muted:#4A5F72; --border:#D6D0C2; --serif:'Iowan Old Style','Palatino Linotype','Book Antiqua',Palatino,Georgia,'DejaVu Serif',serif; --sans:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,'DejaVu Sans',sans-serif; --mono:ui-monospace,'Cascadia Mono','SFMono-Regular',Menlo,Consolas,'DejaVu Sans Mono',monospace; }
  * { box-sizing: border-box; }
  html, body { margin:0; padding:0; background:#E9E5DA; color:var(--navy); }
  body { font-family:var(--sans); font-size:14px; line-height:1.5; -webkit-font-smoothing:antialiased; }
  .sheet { max-width:1180px; margin:0 auto; background:var(--cream); padding:44px 52px 36px; box-shadow:0 10px 40px -20px rgba(23,48,71,.35); }
  .kicker { font-size:12px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--teal); }
  h1 { font-family:var(--serif); font-weight:600; font-size:40px; line-height:1.08; letter-spacing:-.015em; margin:10px 0 12px; }
  h2 { font-family:var(--serif); font-weight:600; font-size:26px; letter-spacing:-.01em; margin:0 0 8px; }
  h3 { font-family:var(--serif); font-weight:600; font-size:20px; margin:26px 0 8px; }
  h4 { font-size:14px; letter-spacing:.02em; margin:18px 0 6px; }
  .lede { font-size:16px; color:#2c4458; max-width:860px; margin:0 0 14px; }
  ul.meta { list-style:none; display:flex; flex-wrap:wrap; gap:8px 10px; padding:0; margin:0 0 26px; }
  ul.meta li { font-size:12.5px; background:var(--paper); border:1px solid var(--border); border-radius:999px; padding:5px 13px; }
  main > section { margin-top:34px; padding-top:26px; border-top:2px solid var(--navy); }
  code { font-family:var(--mono); font-size:.92em; background:rgba(23,48,71,.06); padding:1px 5px; border-radius:4px; }
  .muted { color:var(--muted); } .small { font-size:12.5px; } .nowrap { white-space:nowrap; }
  .howto { padding-left:20px; margin:8px 0 14px; } .howto li { margin-bottom:7px; max-width:980px; }
  .callout { border-radius:9px; padding:11px 14px; margin:12px 0; font-size:13px; }
  .callout-warn { background:var(--warn-soft); border:1px solid rgba(132,62,54,.35); color:#5e2a24; }
  .callout-teal { background:var(--teal-soft); border:1px solid rgba(20,103,95,.35); }
  table { width:100%; border-collapse:collapse; margin:10px 0 18px; background:var(--paper); font-size:12.5px; }
  th { text-align:left; font-size:11px; letter-spacing:.06em; text-transform:uppercase; color:var(--muted); border-bottom:2px solid var(--navy); padding:7px 8px; vertical-align:bottom; }
  td { border-bottom:1px solid var(--border); padding:8px; vertical-align:top; }
  tr { break-inside:avoid; }
  .tag { display:inline-block; font-size:11px; font-weight:600; border-radius:999px; padding:2px 9px; line-height:1.5; white-space:nowrap; border:1px solid transparent; }
  .tag-warn { background:var(--amber-soft); color:var(--amber-ink); border-color:rgba(214,163,74,.6); }
  .tag-amber { background:var(--amber-soft); color:var(--amber-ink); border-color:rgba(214,163,74,.6); }
  .tag-teal { background:var(--teal-soft); color:var(--teal); border-color:rgba(20,103,95,.35); }
  .tag-ghost { background:var(--paper); color:var(--muted); border-color:var(--border); }
  .tag-danger { background:var(--warn-soft); color:var(--warn); border-color:rgba(132,62,54,.4); }
  .pack-head { display:flex; align-items:flex-start; gap:14px; margin-bottom:12px; }
  .pack-head > div { flex:1; } .pack-head h2 { margin-bottom:2px; }
  .rule-no { flex:none; display:inline-flex; align-items:center; justify-content:center; width:42px; height:42px; border-radius:11px; background:var(--navy); color:var(--cream); font-family:var(--serif); font-size:19px; font-weight:700; }
  dl.kv { display:grid; grid-template-columns:190px 1fr; gap:6px 16px; margin:12px 0 6px; font-size:13px; }
  dl.kv dt { font-weight:700; color:var(--muted); font-size:11.5px; letter-spacing:.05em; text-transform:uppercase; padding-top:2px; }
  dl.kv dd { margin:0; }
  article.rule { background:var(--paper); border:1px solid var(--border); border-radius:11px; padding:16px 18px 14px; margin:14px 0; break-inside:avoid-page; }
  .rule-head { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:8px; flex-wrap:wrap; }
  .rule-title h3 { margin:0; font-size:18px; }
  .claim, .student { margin:6px 0; font-size:13.5px; }
  .lbl { display:block; font-size:10.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); margin-bottom:2px; }
  .probe { margin:5px 0 4px; padding-left:18px; } .probe li { margin-bottom:3px; }
  .signatures { display:grid; grid-template-columns:repeat(3,1fr); gap:20px; margin-top:16px; }
  .sig { background:var(--paper); border:1px solid var(--border); border-radius:11px; padding:14px 16px; break-inside:avoid; }
  .sig h4 { margin:0 0 2px; } .sig .role { font-size:11.5px; color:var(--muted); min-height:32px; }
  .sig .line { border-bottom:1px solid var(--navy); height:30px; margin-top:10px; } .sig .cap { font-size:11px; color:var(--muted); margin-top:3px; }
  .check { white-space:nowrap; font-size:12px; line-height:1.7; }
  footer { margin-top:34px; padding-top:14px; border-top:1px solid var(--border); display:flex; justify-content:space-between; gap:20px; flex-wrap:wrap; font-size:11.5px; color:var(--muted); }
  @media print {
    html, body { background:#fff; }
    .sheet { max-width:none; box-shadow:none; padding:0; background:#fff; }
    main > section { break-before:auto; }
    a { color:inherit; text-decoration:none; }
  }
  @page { size: A4; margin: 14mm 12mm; }
`;

export function renderReviewPackHtml({ packs, appVersion }: ReviewPackOptions): string {
  const fingerprint = reviewPackFingerprint(packs, appVersion);
  const totals = packs.reduce(
    (acc, p) => ({
      enquiries: acc.enquiries + p.enquiries.length,
      activities: acc.activities + p.activities.length,
      sources: acc.sources + p.sources.length,
      claims: acc.claims + p.claims.length,
      rules: acc.rules + p.diagnosticRules.length,
    }),
    { enquiries: 0, activities: 0, sources: 0, claims: 0, rules: 0 },
  );
  const pendingPacks = packs.filter((p) => p.reviewState !== 'reviewed').length;
  const unresolvedRights = packs.flatMap((p) =>
    p.sources.filter((s) => s.rightsStatus === 'unresolved-for-reproduction').map((s) => `${p.id}/${s.id}`),
  );

  const summaryRows = packs
    .map(
      (p, i) =>
        `<tr><td>${String(i + 1).padStart(2, '0')}</td><td><code>${esc(p.id)}</code><br><strong>${esc(p.title)}</strong></td><td>${esc(p.periodLabel)}</td><td>${esc(p.ageBand)}</td><td class="nowrap">${p.enquiries.length} / ${p.activities.length}</td><td class="nowrap">${p.sources.length} / ${p.claims.length}</td><td class="nowrap">${p.events.length} / ${p.entities.length} / ${p.places.length} / ${p.relationships.length}</td><td class="nowrap">${p.diagnosticRules.length}</td><td>${p.reviewState === 'reviewed' ? '<span class="tag tag-teal">reviewed</span>' : `<span class="tag tag-warn">${esc(p.reviewState)}</span>`}</td></tr>`,
    )
    .join('\n            ');

  const decisionRows = packs
    .map(
      (p, i) =>
        `<tr><td>${String(i + 1).padStart(2, '0')}</td><td><code>${esc(p.id)}</code> · ${esc(p.title)}</td><td class="check">☐ Approve as reviewed<br>☐ Revise<br>☐ Keep as technical preview</td><td class="check">☐ Approve as reviewed<br>☐ Revise<br>☐ Keep as technical preview</td><td class="check">☐ Approve as reviewed<br>☐ Revise<br>☐ Keep as technical preview</td><td></td></tr>`,
    )
    .join('\n            ');

  const ruleSignRows = packs
    .flatMap((p) =>
      p.diagnosticRules.map(
        (r) =>
          `<tr><td><code>${esc(p.id)}</code></td><td><code>${esc(r.code)}</code><br><span class="small muted">${esc(r.id)}</span></td><td class="small">${esc(r.candidate)}</td><td class="check">☐ Approve<br>☐ Revise<br>☐ Reject</td><td class="check">☐ Approve<br>☐ Revise<br>☐ Reject</td><td class="check">☐ Approve<br>☐ Revise<br>☐ Reject</td><td></td></tr>`,
      ),
    )
    .join('\n            ');

  return `<!doctype html>
<html lang="en" data-fingerprint="${fingerprint}" data-content-version="${esc(appVersion)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Chronicle — Preview content review pack (review pending)</title>
<!--
  GENERATED FILE — do not hand-edit. Rebuild with: npm run review:pack
  Source of truth: src/content/packs/*.ts (loaded through src/content/registry.ts)
  Content version: ${esc(appVersion)} · fingerprint: ${fingerprint}
-->
<style>${STYLE}</style>
</head>
<body>
<div class="sheet">
  <header class="masthead">
    <div class="kicker">Chronicle · Historical reasoning environment · Content review</div>
    <h1>Preview content review pack</h1>
    <p class="lede">${packs.length} bundled preview packs prepared for independent historical-educator and content-rights review. Every pack in this document is marked <strong>technical preview (draft), review pending</strong> — none of it is classroom-certified content.</p>
    <ul class="meta">
      <li>App version <code>${esc(appVersion)}</code></li>
      <li>${packs.length} packs · ${totals.enquiries} enquiries · ${totals.activities} activities · ${totals.sources} sources · ${totals.claims} claims · ${totals.rules} diagnostic rules</li>
      <li>Content fingerprint <code>${fingerprint}</code></li>
      <li>Packs not yet reviewed: ${pendingPacks} of ${packs.length}</li>
      <li>Sources with unresolved rights: ${unresolvedRights.length}</li>
    </ul>
  </header>
  <main>
    <section id="how-to-review">
      <h2>How to review this pack</h2>
      <ol class="howto">
        <li><strong>Historical accuracy (history educator, independent).</strong> For each pack, check that event dates and extents (including BCE/CE handling and overlapping periods) are defensible, that claims are correctly labelled as documented fact, reported claim or interpretation, that the teacher guide and example response are sound, and that the diagnostic rule candidates describe plausible patterns rather than diagnoses.</li>
        <li><strong>Content rights, representation and sensitivity (rights reviewer, independent).</strong> Check that every source lists an accurate archival catalogue ID and origin family, that derivative or digest sources are not presented as independent corroboration, that rights status and licence notes are accurate, and that wording about excluded groups is accurate and appropriate for the stated age band.</li>
        <li><strong>Classroom usability (educator / pedagogy reviewer).</strong> Check that the enquiry questions, scaffolds, optional probes, rubric descriptors and estimated durations are usable in a real classroom and that no activity demands an inference the declared evidence cannot support.</li>
        <li><strong>Record the decision.</strong> Mark every pack Approve / Revise / Keep as technical preview on the sign-off sheet, mark each diagnostic rule, and sign. Only after both independent reviewers approve the same pack is it recorded in the pack's <code>reviews</code> manifest and its <code>reviewState</code> promoted. <code>npm run validate:content</code> and <code>npm test</code> verify the pack structure.</li>
      </ol>
      <div class="callout callout-warn"><strong>This pack is not evidence of review.</strong> Generating, printing or sharing it does not approve anything. Until both reviewers sign and the pack data is updated, the packs stay <code>technical-preview</code> and are labelled that way in the app, README and Coverage view.</div>
    </section>

    <section id="decisions">
      <h2>Decision 1 — review status of each pack</h2>
      <p>Record one column per reviewer. A pack enters a reviewed release only when both independent reviewers approve the same pack revision and all unresolved rights notes are closed.</p>
      <table>
        <thead><tr><th>#</th><th>Pack</th><th>History educator</th><th>Content rights reviewer</th><th>Classroom usability reviewer</th><th>Notes / required changes</th></tr></thead>
        <tbody>
            ${decisionRows}
        </tbody>
      </table>
      <p class="small muted">Owner decision: ☐ Keep both packs as technical preview &nbsp;&nbsp; ☐ Promote reviewed pack(s): ______________________ &nbsp;&nbsp; ☐ Other: ______________________</p>
    </section>

    <section id="summary">
      <h2>Summary of the ${packs.length} bundled preview packs</h2>
      <table>
        <thead><tr><th>#</th><th>Pack</th><th>Period</th><th>Age band</th><th>Enquiries / activities</th><th>Sources / claims</th><th>Events / entities / places / relationships</th><th>Rules</th><th>Review state</th></tr></thead>
        <tbody>
            ${summaryRows}
        </tbody>
      </table>
      <div class="callout callout-teal"><strong>How Chronicle checks work.</strong> Scoped checks return <em>✓ Supported</em>, <em>! Conflict</em>, <em>~ Ambiguous / overlap</em>, <em>○ Insufficient</em>, <em>□ Structure check</em> or <em>✎ Teacher review</em>. Unencoded plausible historical claims are always routed to teacher review, never rejected as wrong; Argument never grades essays. Diagnostic rules are candidate observations paired with optional, skippable probes — never permanent student labels.</div>
    </section>${packs.map((p, i) => packSection(p, i + 1)).join('')}

    <section id="signoff">
      <h2>Sign-off sheet</h2>
      <p>Both independent reviewers mark each pack and each diagnostic rule. A rule is approved for a reviewed pack only when both reviewer columns show Approve. Personal signatures and contact details stay in the project owner's private records — record only roles or initials, dates and decisions in the public repository.</p>
      <table class="sign">
        <thead><tr><th>Pack</th><th>Rule</th><th>Candidate pattern</th><th>History review</th><th>Rights / representation review</th><th>Classroom review</th><th>Notes / required changes</th></tr></thead>
        <tbody>
            ${ruleSignRows || '<tr><td colspan="7" class="muted">No diagnostic rules to sign off.</td></tr>'}
        </tbody>
      </table>
      <div class="signatures">
        <div class="sig">
          <h4>History educator</h4>
          <div class="role">Confirms historical accuracy of events, claims, sources, teacher guides and rule candidates</div>
          <div class="line"></div><div class="cap">Name</div>
          <div class="line"></div><div class="cap">Signature &amp; date</div>
        </div>
        <div class="sig">
          <h4>Content rights reviewer</h4>
          <div class="role">Confirms catalogue IDs, origin families, rights status, licence notes and representation</div>
          <div class="line"></div><div class="cap">Name</div>
          <div class="line"></div><div class="cap">Signature &amp; date</div>
        </div>
        <div class="sig">
          <h4>Classroom reviewer / project owner</h4>
          <div class="role">Confirms classroom usability, age band and the scope decision for this revision</div>
          <div class="line"></div><div class="cap">Name</div>
          <div class="line"></div><div class="cap">Signature &amp; date</div>
        </div>
      </div>
    </section>

    <footer>
      <span>Generated from <code>src/content/packs/*.ts</code> by <code>npm run review:pack</code> · app version ${esc(appVersion)} · fingerprint ${fingerprint}. Do not hand-edit.</span>
      <span>Not evidence of review · original content licence CC BY 4.0 proposed (<code>docs/CONTENT-LICENCE.md</code>)</span>
    </footer>
  </main>
</div>
</body>
</html>
`;
}
