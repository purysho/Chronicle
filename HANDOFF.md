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

## Known limits
- Storage uses `localStorage` with graceful fallback and explicit backup export/restore (IndexedDB migration planned for v1.0 scale).
- Release badges and public GitHub Pages URLs are not yet live until the owner pushes to GitHub, enables Pages → GitHub Actions, and tags `v0.1.0`.
- Unit tests (`tests/core.test.ts`) and Playwright E2E tests (`tests/e2e.spec.js`) are committed in the repo for CI verification.
- First-time external verification checks: run `npm ci && npm run typecheck && npm test && npm run build && npm run test:e2e`.
