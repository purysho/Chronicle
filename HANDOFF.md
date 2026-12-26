# Chronicle — Handoff (v0.1.0 technical preview)

## Status
- Built as a local-first, zero-backend React + TypeScript + Vite web app directly from `Chronicle_Master_Technical_Specification.md` (`CH-SRS-001` rev 0.1-R).
- External web fetch to `https://github.com/purysho/Axiom` was unavailable in the authoring workspace, so Axiom's documented precedents (typed checking, evidence-constrained intervention, portable outputs) were applied from the attached spec.
- Both bundled starter packs (`CH-P001` British parliamentary suffrage and `CH-P002` US constitutional founding, 1777–1791) are explicitly marked **technical preview (draft)** and contain original authored summaries referencing public archival catalogue IDs. They are **not** certified classroom-ready until independent educator and rights review.

## What works
- **Pure deterministic core engines:** BCE/CE interval temporal engine (no year zero, overlap vs definite separation, Kahn cycle check), Atlas typed relationship engine (anti-inference: unencoded claims routed to `teacher-review`), Lens provenance & origin-family corroboration engine, Contrast dimension/criterion matrix, Argument structural-only checker (no automatic essay grading), and data-only Intervention rule engine (`CH-R01`, `CH-R05`, `CH-R10`) with optional skippable probes.
- **Teacher Studio:** Search/filter catalogue, scaffold selector, immutable freeze & validate with SHA-256 canonical hash, offline standalone HTML export (safe JSON escaping), assignment JSON export, print worksheet, separate teacher guide & descriptive rubric, Response Review import preview with rubric annotation and formula-safe CSV export.
- **Student Player:** Guest mode with optional local alias and shared-device warning, persistent Lens Evidence Desk, all 5 linked modules with keyboard alternatives (no drag required), optional probes, local draft saving, and `.chronicle-response.json` export.
- **Classroom Mode:** Single task card, large type, manual reveal button, zero student data displayed.
- **Private Pack Author:** Guided form creating unreviewed private drafts with fail-closed validation.
- **Help / Quickstart / Backup:** Full local backup export/restore JSON and confirmed clear-all-local-data control.

## Known limits & CI notes
- Storage uses IndexedDB (`chronicle` v1 atomic workspace snapshot) with one-time legacy `localStorage` migration, `localStorage` fallback when IndexedDB is unavailable, and a Strict Guest Mode (`guestNoWrite`) toggle in Help. Help still provides full JSON backup export/restore and confirmed clear-all controls.
- `package-lock.json` is committed and `@types/node` is pinned in `devDependencies` so `npm ci` and `cache: npm` work in GitHub Actions.
- Verified in Linux (clean install): `npm ci`, `npm run typecheck`, `npm run validate:content`, `npm test` (10/10), `npm run build`, and `npm run test:e2e` (5/5 in Chromium).
- GitHub Pages deploys via `.github/workflows/pages.yml` once Settings → Pages → Source is set to **GitHub Actions**; a `v*` tag matching `package.json` version builds release artifacts (`Chronicle.html`, `SHA256SUMS.txt`) without auto-overwriting existing releases.
- Both packs remain **technical preview (draft)** until independent historical educator and rights review is recorded.
