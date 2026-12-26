import {
  CHRONICLE_LIMITS,
  escapeCsvCell,
  hasDangerousKey,
  safeJsonForScriptTag,
  slugify,
} from '../core/limits.ts';
import { formatTemporalExtent } from '../core/temporal.ts';
import type { FrozenAssignment, Pack, ResponseBundle } from '../core/types.ts';

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadAssignmentJson(assignment: FrozenAssignment): void {
  const slug = slugify(assignment.enquiry.title);
  triggerDownload(
    `${slug}.chronicle-assignment.json`,
    JSON.stringify(assignment, null, 2),
    'application/json;charset=utf-8'
  );
}

export function downloadResponseJson(response: ResponseBundle, enquiryTitle: string): void {
  const slug = slugify(enquiryTitle);
  const aliasPart = response.alias ? `-${slugify(response.alias)}` : '';
  triggerDownload(
    `${slug}${aliasPart}.chronicle-response.json`,
    JSON.stringify(response, null, 2),
    'application/json;charset=utf-8'
  );
}

export function downloadPackJson(pack: Pack): void {
  const slug = slugify(pack.title);
  triggerDownload(
    `${slug}.chronicle-pack.json`,
    JSON.stringify(pack, null, 2),
    'application/json;charset=utf-8'
  );
}

export function downloadJsonFile(filename: string, data: unknown): void {
  triggerDownload(filename, JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
}

/**
 * Formula-safe CSV export of structured check outcomes (CH-F29 / §10.1).
 * Never ranks essays or assigns automated historical grades.
 */
export function exportResponsesCsv(responses: ResponseBundle[], filename = 'chronicle-evidence-report.csv'): void {
  const header = [
    'Response ID',
    'Local Alias',
    'Pack ID',
    'Pack Revision',
    'Assignment Hash (prefix)',
    'Scaffold Level',
    'Activity ID',
    'Attempts',
    'Check Status',
    'Reason Code',
    'Teacher Note / Rubric Summary',
  ];

  const rows: string[][] = [header];

  for (const r of responses) {
    const attemptList = Object.values(r.attempts);
    const rubricSummary = r.teacherReview
      ? Object.entries(r.teacherReview.criterionLevels)
          .map(([k, v]) => `${k}: ${v}`)
          .join('; ')
      : 'Pending human review';

    if (attemptList.length === 0) {
      rows.push([
        r.responseId,
        r.alias || 'Guest',
        r.packId,
        r.packRevision,
        r.assignmentHash.slice(0, 12),
        r.scaffoldLevel,
        '(none)',
        '0',
        'not-attempted',
        '-',
        rubricSummary,
      ]);
      continue;
    }

    for (const att of attemptList) {
      const checks = att.checks.length > 0 ? att.checks : [{ status: 'teacher-review', reasonCode: 'OPEN_WORK' }];
      for (const ch of checks) {
        rows.push([
          r.responseId,
          r.alias || 'Guest',
          r.packId,
          r.packRevision,
          r.assignmentHash.slice(0, 12),
          r.scaffoldLevel,
          att.activityId,
          String(att.attemptCount),
          ch.status,
          ch.reasonCode,
          r.teacherReview?.activityAnnotations[att.activityId] || rubricSummary,
        ]);
      }
    }
  }

  const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  triggerDownload(filename, csv, 'text/csv;charset=utf-8');
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates a self-contained, offline-runnable standalone HTML handout/worksheet
 * embedding the frozen assignment JSON safely inside a non-executable script block
 * (CH-F19 / §9.3 / §10.1 — zero external runtime dependencies).
 */
export function downloadStandaloneHtml(assignment: FrozenAssignment): void {
  const slug = slugify(assignment.enquiry.title);
  const safeData = safeJsonForScriptTag(assignment);
  const eventsHtml = assignment.events
    .map(
      (ev) =>
        `<tr><td><strong>${escapeHtml(ev.label)}</strong></td><td>${escapeHtml(formatTemporalExtent(ev.extent))}</td><td>${escapeHtml(ev.summary)}</td></tr>`
    )
    .join('');

  const sourcesHtml = assignment.sources
    .map(
      (s) =>
        `<div class="src"><h4>${escapeHtml(s.title)}</h4>
         <p class="meta">${escapeHtml(s.sourceType)} · Created: ${escapeHtml(formatTemporalExtent(s.creationExtent))} · About: ${escapeHtml(formatTemporalExtent(s.subjectExtent))} · Origin: ${escapeHtml(s.originFamilyId)} · Cat: ${escapeHtml(s.catalogueId)}</p>
         ${s.fragments.map((f) => `<blockquote>${escapeHtml(f.text)}<br><small>${escapeHtml(f.attribution)} [${escapeHtml(f.representation)}]</small></blockquote>`).join('')}
         <p class="meta"><em>Limitations:</em> ${escapeHtml(s.limitations)}</p></div>`
    )
    .join('');

  const activitiesHtml = assignment.activities
    .map(
      (a, i) =>
        `<section class="act"><h3>Activity ${i + 1}: ${escapeHtml(a.title)}</h3>
         <p>${escapeHtml(a.prompt)}</p>
         <p class="meta">Scope: ${escapeHtml(a.scope)} · Scaffold (${escapeHtml(assignment.options.scaffoldLevel)}): ${escapeHtml(a.scaffoldHints[assignment.options.scaffoldLevel])}</p>
         <div class="write-box">Student response / evidence notes:</div></section>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'none';" />
<title>${escapeHtml(assignment.enquiry.title)} — Chronicle Frozen Lesson</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #173047; background: #FAF8F3; margin: 0; padding: 1.5rem; line-height: 1.5; }
  main { max-width: 900px; margin: 0 auto; background: #fff; border: 1px solid #ddd6c9; border-top: 4px solid #173047; padding: 1.75rem; }
  h1, h2, h3, h4 { font-family: Georgia, serif; margin: 0 0 .45rem; }
  .meta { font-size: .84rem; color: #52677b; }
  .notice { background: #fbf4e4; border-left: 4px solid #D6A34A; padding: .7rem .9rem; margin: 1rem 0; font-size: .9rem; }
  table { width: 100%; border-collapse: collapse; margin: .75rem 0 1.25rem; font-size: .9rem; }
  th, td { border: 1px solid #ddd6c9; padding: .5rem .6rem; text-align: left; vertical-align: top; }
  th { background: #f3efe6; }
  .src { border: 1px solid #ddd6c9; border-left: 3px solid #14675F; padding: .75rem .9rem; margin: .75rem 0; }
  blockquote { margin: .45rem 0; padding: .45rem .7rem; background: #FAF8F3; border-left: 2px solid #bfb6a4; }
  .act { border-top: 1px solid #ddd6c9; padding-top: 1rem; margin-top: 1rem; }
  .write-box { min-height: 78px; border: 1px dashed #bfb6a4; padding: .5rem; margin-top: .5rem; color: #52677b; font-size: .84rem; }
  @media print { body { background: #fff; padding: 0; } main { border: none; padding: 0; } }
</style>
</head>
<body>
<main>
  <p class="meta">Chronicle · Frozen Offline Lesson · Pack ${escapeHtml(assignment.packId)} rev ${escapeHtml(assignment.packRevision)} · Hash ${escapeHtml(assignment.assignmentHash.slice(0, 12))}</p>
  <h1>${escapeHtml(assignment.enquiry.title)}</h1>
  <p><strong>Enquiry question:</strong> ${escapeHtml(assignment.enquiry.question)}</p>
  <p>${escapeHtml(assignment.enquiry.contextSummary)}</p>
  ${assignment.options.teacherInstructions ? `<div class="notice"><strong>Teacher instructions:</strong> ${escapeHtml(assignment.options.teacherInstructions)}</div>` : ''}
  ${assignment.packReviewState !== 'reviewed' ? `<div class="notice"><strong>Review status:</strong> ${escapeHtml(assignment.packReviewState)} — preview/draft material, not certified classroom-ready.</div>` : ''}
  <h2>Chronology reference</h2>
  <table><thead><tr><th>Event</th><th>Date extent</th><th>Summary</th></tr></thead><tbody>${eventsHtml}</tbody></table>
  <h2>Evidence &amp; sources</h2>
  ${sourcesHtml}
  <h2>Activities</h2>
  ${activitiesHtml}
  <p class="meta" style="margin-top:1.5rem">Exported from Chronicle (local-first, zero tracking). Teacher rubric and keys are kept separate.</p>
</main>
<script id="chronicle-frozen-assignment" type="application/json">${safeData}</script>
</body>
</html>`;

  triggerDownload(`${slug}.chronicle.html`, html, 'text/html;charset=utf-8');
}

/**
 * Safely parse and validate an imported ResponseBundle JSON (CH-F22 / CH-F30).
 */
export function parseResponseImport(
  rawText: string
): { ok: true; response: ResponseBundle } | { ok: false; error: string } {
  if (rawText.length > CHRONICLE_LIMITS.maxResponseBytes) {
    return { ok: false, error: 'Response file exceeds the 5 MiB safety limit.' };
  }
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Response file must be a JSON object.' };
    }
    if (hasDangerousKey(parsed)) {
      return { ok: false, error: 'Response file contains forbidden prototype keys.' };
    }
    const r = parsed as Partial<ResponseBundle>;
    if (r.kind !== 'chronicle.response' || r.schemaVersion !== 1) {
      return { ok: false, error: 'Unsupported response bundle kind or schema version.' };
    }
    if (!r.responseId || !r.assignmentHash || !r.packId || !r.packRevision) {
      return { ok: false, error: 'Response file is missing required pack/assignment hash references.' };
    }
    return { ok: true, response: r as ResponseBundle };
  } catch {
    return { ok: false, error: 'Response file is not valid JSON.' };
  }
}
