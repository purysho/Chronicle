# Chronicle — Handoff (v0.1.0 technical preview)

## Status
- Built as a local-first, zero-backend React + TypeScript + Vite web app directly from `Chronicle_Master_Technical_Specification.md` (`CH-SRS-001` rev 0.1-R).
- Presentation benchmarked against the Axiom repository (`uploads/Axiom-source.zip`): Axiom-style README with hero, real screenshots, one-click install table, checksum guidance, generated review pack, release contract helper and GitHub templates.
- Both bundled starter packs (`CH-P001` British parliamentary suffrage and `CH-P002` US constitutional founding, 1777–1791) are explicitly marked **technical preview (draft)** and contain original authored summaries referencing public archival catalogue IDs. They are **not** certified classroom-ready until independent history educator and content-rights review.

## What works
- **Pure deterministic core engines:** BCE/CE interval temporal engine (no year zero, overlap vs definite separation, Kahn cycle check), Atlas typed relationship engine (anti-inference: unencoded claims routed to `teacher-review`), Lens provenance & origin-family corroboration engine, Contrast dimension/criterion matrix, Argument structural-only checker (no automatic essay grading), and data-only Intervention rule engine (`CH-R01`, `CH-R05`, `CH-R10`) with optional skippable probes.
- **Teacher Studio:** Search/filter catalogue, scaffold selector, immutable freeze & validate with SHA-256 canonical hash, offline standalone HTML export (safe JSON escaping), assignment JSON export, print worksheet, separate teacher guide & descriptive rubric, Response Review import preview with rubric annotation and formula-safe CSV export.
- **Student Player:** Guest mode with optional local alias and shared-device warning, persistent Lens Evidence Desk, all 5 linked modules with keyboard alternatives (no drag required), optional probes, local draft saving, and `.chronicle-response.json` export.
- **Classroom Mode:** Single task card, large type, manual reveal button, zero student data displayed.
- **Private Pack Author:** Guided form creating unreviewed private drafts with fail-closed validation.
- **Coverage:** Loaded packs, review status, module/engine limits and diagnostic rule inventory.
- **Help / Quickstart / Backup:** Quickstart, scoped-check vocabulary, full local backup export/restore JSON, confirmed clear-all-local-data control, Strict Guest Mode, and the **One-click install & offline use** panel (PWA install when the browser offers it, offline status, live app, `Chronicle.html`, `SHA256SUMS.txt`, GitHub Desktop, fork, clone).
- **PWA / offline:** manifest with PNG + SVG icons, build-time service worker (`dist/sw.js`) with a build-specific cache name, production-only registration, Open Graph/Twitter meta tags, and a single-file `Chronicle.html` standalone build.
- **Repository presentation:** README hero (`docs/assets/hero.png`), social preview (`public/icons/social-preview.png`), real 1280×800 screenshots (`docs/screenshots/*.jpg`), printable review pack (`docs/review/preview-review-pack.html`), pilot kit, accessibility checklist, decisions/ADRs, issue templates, PR template and Dependabot.

## Known limits & CI notes
- Storage uses IndexedDB (`chronicle` v1 atomic workspace snapshot) with one-time legacy `localStorage` migration, `localStorage` fallback when IndexedDB is unavailable, and a Strict Guest Mode (`guestNoWrite`) toggle in Help.
- `package-lock.json` is committed and `@types/node` is pinned in `devDependencies` so `npm ci` and `cache: npm` work in GitHub Actions.
- **No desktop installers or signed binaries** exist in v0.1.0. The only release artifact is `Chronicle.html` plus `SHA256SUMS.txt`; the release links return 404 until a matching `v0.1.0` tag is pushed.
- `npm run build:standalone` writes `release-artifacts/Chronicle.html`; the release workflow (`.github/workflows/release.yml`) runs the same script, then `node release.mjs --write-sums` / `--verify`, and publishes on a `v*` tag without overwriting an existing Release.
- **Verified in Linux (clean install):** `npm ci`, `npm run typecheck`, `npm run validate:content`, `npm run check:release`, `npm test` (16/16, including review-pack freshness and standalone-build tests), `npm run build`, `npm run build:standalone` + `release.mjs --write-sums/--verify`, and `npm run test:e2e` (7/7 in Chromium, including the Help install panel and service-worker readiness). Generated assets were produced by `generate:icons`, `capture:screenshots`, `capture:brand` and `review:pack` in that same environment.
- GitHub Pages deploys via `.github/workflows/pages.yml` once Settings → Pages → Source is **GitHub Actions**.
- The README `docs/assets/hero.png`, `public/icons/social-preview.png`, `public/icons/icon-192.png`/`icon-512.png` and `docs/screenshots/*.jpg` are generated files committed to the repo; regenerate with `npm run generate:icons`, `npm run capture:screenshots` and `npm run capture:brand` (needs Chromium).
- Both packs remain **technical preview (draft)** until independent historical-educator and content-rights review is recorded (see `docs/DECISIONS.md` and `docs/review/README.md`).
