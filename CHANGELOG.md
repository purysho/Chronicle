# Changelog

All notable changes to Chronicle are recorded here. Versions follow [Semantic Versioning](https://semver.org/); the project stays below `1.0.0` while preview packs remain unreviewed.

## [Unreleased]

### Added — Axiom-parity presentation & one-click install

- **PWA install & offline support:** pure-Node PNG icon generator (`npm run generate:icons` → `public/icons/icon-192.png`, `icon-512.png`), build-time service worker (`dist/sw.js`, cache name `chronicle-<version>-<hash>`, network-first navigation, cache-first hashed assets, same-origin only), production-only registration in `src/main.tsx`, manifest icons/categories, Open Graph/Twitter meta tags and CSP entries for `worker-src`/`manifest-src`.
- **In-app install panel** (`Help → One-click install & offline use`) and conditional header **Install app** button driven by the real `beforeinstallprompt` event; offline-cache and network status; links to the live app, `Chronicle.html`, `SHA256SUMS.txt`, GitHub Desktop, fork, clone and source.
- **Single-file offline HTML build** (`scripts/build-standalone.mjs`, `npm run build:standalone`): inlines every stylesheet and script, embeds the SVG icon as a data URI, removes manifest/sibling links, escapes inline payloads and tightens the CSP to `connect-src 'none'`.
- **Release contract helper** (`release.mjs`: `--contract`, `--write-sums`, `--verify`, `--check`) and `npm run check:release`; release workflow now ships the self-contained `Chronicle.html` + `SHA256SUMS.txt`; CI runs the contract check and standalone build.
- **Printable preview review pack** (`src/content/reviewPack.ts`, `scripts/build-review-pack.mjs`, `npm run review:pack` → `docs/review/preview-review-pack.html`), deterministic with an embedded content fingerprint; `tests/review-pack.test.ts` fails if the committed pack is stale.
- **Real brand assets:** `scripts/capture-screenshots.mjs` captures `docs/screenshots/{teacher-studio,student-player,coverage,classroom-mode}.jpg` from the production build; `scripts/capture-brand.mjs` + `scripts/templates/brand.html` render `docs/assets/hero.png` (1600×720) and `public/icons/social-preview.png` (1600×900).
- **Documentation & repository polish:** rewritten README in the Purysho/Axiom style (hero, screenshots, one-click install table, checksum verification, honest preview status); new [classroom pilot kit](docs/CLASSROOM-PILOT.md), expanded [accessibility checklist](docs/ACCESSIBILITY.md), [decisions & ADRs](docs/DECISIONS.md), [help](docs/HELP.md), [content licence](docs/CONTENT-LICENCE.md), [release contract](docs/release.md), [contributing](CONTRIBUTING.md), [security policy](SECURITY.md), GitHub issue templates, pull-request template and Dependabot config.
- **Tests:** `tests/standalone.test.ts` (inlining, escaping, fail-closed), `tests/review-pack.test.ts` (freshness, determinism, no scripts/external resources), expanded `tests/release-contract.test.ts` and Playwright E2E checks for the install panel and service-worker readiness.

### Changed

- Pages workflow touches `dist/.nojekyll` and uses a `pages` concurrency group.

## 0.1.0 (technical preview) — 2026-12-26

- Initial browser-first technical preview of Chronicle (`CH-SRS-001` rev 0.1-R).
- Five linked modules: **Chronicle**, **Atlas**, **Lens**, **Contrast**, and **Argument**, plus shared data-only **Intervention** engine.
- Two draft technical-preview packs (`CH-P001` British parliamentary suffrage, `CH-P002` US constitutional founding, 1777–1791) with origin-family / derivative source detection.
- Aligned with Axiom benchmark:
  - Atomic **IndexedDB** storage (`src/storage/idb.ts`) with one-time legacy `localStorage` migration, fallback, and strict **Guest Mode (no device writes)**.
  - **Coverage** manifest view displaying pack review status, curriculum framework notes, diagnostic rule inventory, and declared engine limits.
  - Single-source-of-truth release contract (`src/config/release.ts`) and contract test (`tests/release-contract.test.ts`).
  - Content validation CLI script (`scripts/validate-content.mjs`), PWA manifest (`public/manifest.webmanifest`), and vector app icon (`public/icons/icon.svg`).
  - Standard Purysho documentation (`CONTRIBUTING.md`, `SECURITY.md`, `docs/ACCESSIBILITY.md`, `docs/HELP.md`, `docs/DECISIONS.md`, `docs/CONTENT-LICENCE.md`).
  - Committed `package-lock.json` and `@types/node` so CI `npm ci` and `cache: npm` work; fixed strict TypeScript issues in `src/content/compiler.ts` (claim evidence validation) and `tests/core.test.ts` (narrowed activity configs); added `npm run validate:content` to CI verify.
