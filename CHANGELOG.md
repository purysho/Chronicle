# Changelog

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
