# Open decisions, owner actions and architecture decisions

This file records what only the project owner/reviewers can decide, what working default the build currently assumes, when each is needed, and the architecture decisions already taken. Nothing here is represented as approved.

## 1. What is needed from the owner first

| Order | Decision / action | Why it matters | Working default already in the build |
|---|---|---|---|
| 1 | **Independent review of the two preview packs** — appoint a history educator and a content-rights reviewer (or record an explicit scope reduction) | The packs are preview drafts and must not be presented as classroom-certified. This is the main v1.0 blocker. | Packs stay `reviewState: "technical-preview"`; the product owner's manifest entry is scoped to "Technical preview fixture only". App, Coverage, exports and README show "review pending". |
| 2 | **Promote, revise or retire each pack** after review | Decides which content enters a reviewed release. | Both packs remain bundled previews; the [review pack](review/preview-review-pack.html) gathers the sign-off material. |
| 3 | **Content licence confirmation** (ADR-007) | Original summaries need a stated licence before wider reuse. | Code MIT; original educational content offered under CC BY 4.0 as a proposed baseline ([CONTENT-LICENCE.md](CONTENT-LICENCE.md)). |
| 4 | **Publish the `v0.1.4` GitHub Release** (`git tag v0.1.4 && git push origin v0.1.4`) | Makes the `Chronicle.html`, desktop installer and `SHA256SUMS.txt` download links live. | Release workflow is ready; links return 404 until the tag is pushed. The live PWA works without it. |
| 5 | **Browser/device support target** (e.g. Chromium-only vs. Safari/Firefox parity for installation prompts) | Affects the install UX and test matrix. | PWA install button appears where `beforeinstallprompt` fires; other browsers get plain instructions. |
| 6 | **Target date for a formal accessibility audit** (NVDA / VoiceOver) | Accessibility claims stay honest until then. | Manual script in [ACCESSIBILITY.md](ACCESSIBILITY.md); no WCAG certification claimed. |
| 7 | **Code signing for the desktop installers** (ADR-008) | Unsigned Windows/macOS builds trigger SmartScreen and Gatekeeper warnings. | Unsigned Electron builds from GitHub Actions; no certificate is configured and no signature is claimed. |

## 2. Architecture Decision Records (summary)

- **ADR-001 — Browser-first local-first runtime.** React 19 + TypeScript + Vite 6 with zero backend, zero accounts, and zero remote fonts/CDNs. The single-file offline HTML is the portable fallback; desktop packaging (ADR-008) wraps that file rather than replacing the browser build.
- **ADR-002 — Pure deterministic engines.** Temporal (BCE/CE, no year zero, Kahn DAG), Atlas (anti-inference `teacher-review` routing), Lens (origin-family corroboration), Contrast and Argument (structural-only) live in pure TypeScript modules independent of React. The Intervention rules are data only.
- **ADR-003 — Canonical SHA-256 hashing.** Frozen assignments, pack hashes and response hashes use sorted-key UTF-8 JSON serialisation with a pure-JS SHA-256 fallback so hashing works offline and in Node scripts.
- **ADR-004 — Atomic IndexedDB storage with legacy migration.** Single atomic snapshot in IndexedDB (`chronicle` v1), automatic copy from legacy `localStorage` keys (retained as backup), `localStorage` fallback when IndexedDB is unavailable, and strict `guestNoWrite` mode that never writes to the device.
- **ADR-005 — Data-only packs and honest review labels.** `CH-P001` and `CH-P002` remain `technical-preview` until independent historical-educator and rights review completes; the compiler validates every pack and the review pack is generated from the same data.
- **ADR-006 — Release contract (web + desktop).** The browser-first artifacts (`Chronicle.html`, a self-contained offline build, plus `SHA256SUMS.txt`) remain the core; five unsigned desktop installers (Windows `.exe`, macOS arm64/x64 `.dmg`, Linux AppImage/`.deb`) are added with stable filenames. Mirrored in `src/config/release.ts`, `release.mjs`, `.github/workflows/release.yml`, `electron-builder.yml`, `README.md`, `docs/release.md`, `tests/release-contract.test.ts` and `tests/desktop.test.ts`; `npm run check:release` detects drift.
- **ADR-007 — Content licence (proposed).** Code under MIT; original educational content offered under CC BY 4.0 as a proposed baseline pending owner confirmation. Archival catalogue identifiers are cited for provenance and remain under their own terms.
- **ADR-008 — Unsigned Electron desktop shells built in native CI.** `desktop/main.cjs` loads the byte-identical `Chronicle.html` in a sandboxed renderer (`contextIsolation`, `sandbox`, no Node, no preload, no permission except clipboard writes; `https:` links open in the system browser). `electron-builder.yml` defines the Windows NSIS one-click per-user installer, macOS DMG (arm64 + x64) and Linux AppImage + `.deb`. Each is built on its own GitHub Actions runner and published with the web artifacts; no code-signing certificate is configured, so installers are labelled unsigned everywhere. Electron/electron-builder are devDependencies only and add no runtime dependency to the web app.

## 3. Reversal paths

- **If review rejects a pack:** set `reviewState` to `revoked` (or remove it from `OFFICIAL_PREVIEW_PACKS` in `src/content/registry.ts`), regenerate the review pack, and note it in `CHANGELOG.md`. Imported teacher-private packs are unaffected.
- **If IndexedDB causes problems on managed devices:** the app falls back to `localStorage` automatically; Strict Guest Mode avoids all writes. The legacy keys remain readable.
- **If the PWA install prompt is unwanted:** the install button only appears when the browser offers `beforeinstallprompt`; the install panel in Help still lists the offline HTML and source routes.
- **If the desktop installers cause support burden or signing is not obtained:** remove the `desktop` matrix from `.github/workflows/release.yml` and the desktop rows from the README, `src/config/release.ts` and the Help panel; the browser-first artifacts and links keep working unchanged.
