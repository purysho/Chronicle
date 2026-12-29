# Chronicle

Understand the past. Build the argument.

Chronicle is a free, local-first historical reasoning environment for the classroom and the kitchen table. It checks chronology and intervals **exactly** (BCE/CE with no year zero, definite precedence vs. overlap), keeps context and sources tied to evidence, treats provenance through **origin families** so a derivative digest never counts as independent corroboration, and proposes *candidate* patterns for teacher review — never claiming a cause from a wrong answer or auto-grading an essay. Five pure-TypeScript engines (**Chronicle**, **Atlas**, **Lens**, **Contrast**, **Argument**) share one data-only pack schema and power a teacher studio, a student player, a projection-friendly classroom mode and a coverage manifest.

![Chronicle hero — "Understand the past. Build the argument." A browser window shows the Student Player beside a scoped check trace reading 1918 → 1928 (Supported), 1928 → 1918 as prior cause (Conflict) and unencoded claims (Teacher review).](docs/assets/hero.png)

**Try it:** open the live web app at [purysho.github.io/Chronicle](https://purysho.github.io/Chronicle/) — it installs as a PWA and keeps working offline after the first load, with no account. The [teacher & student help](docs/HELP.md) covers each view and the scoped-check vocabulary; every way to install or run it offline is under [Install &amp; offline](#install--offline).

- **Source:** <https://github.com/purysho/Chronicle> · **Issues:** <https://github.com/purysho/Chronicle/issues>
- **Current version:** `0.1.4` — technical preview. The two included packs (`CH-P001` British parliamentary suffrage, `CH-P002` US constitutional founding, 1777–1791) are **draft preview content pending independent review** and are labelled as such throughout the app.
- **No accounts, no telemetry, no CDNs, no external fonts, no ads, no paid APIs.** Everything runs in your browser or from a single offline HTML file.

## For students

- Work through an enquiry one activity at a time: order events on a timeline, type links between causes and consequences, pick and justify evidence fragments, fill a comparison matrix, then assemble a claim → evidence → reasoning → counterpoint argument.
- The **Lens Evidence Desk** stays beside every activity so sources, provenance notes and origin families are always one click away.
- Scoped checks answer with plain words: **✓ Supported**, **! Conflict**, **~ Ambiguous / overlap**, **○ Insufficient**, **□ Structure check** or **✎ Teacher review**. A later event marked as a prior cause is a conflict; overlapping periods are never marked wrong.
- When a pattern looks worth checking, Chronicle offers an **optional, skippable probe** and labels it as a *candidate* pattern — never a diagnosis and never a permanent label.
- Guest mode writes nothing to the device; otherwise progress stays in this browser's IndexedDB on this device, and you can export your `.chronicle-response.json` at any time.

## For teachers

- Choose a preview pack and enquiry, adapt the scaffold level (*Guided*, *Partially structured*, *Independent*), pick activities and probes, then **Freeze & validate revision** to compile an immutable SHA-256-hashed assignment.
- Export a standalone offline HTML assignment, a printable worksheet, `.chronicle-assignment.json`, or a CSV summary of imported responses. Import student `.chronicle-response.json` files with conflict-aware merging and record your own review notes.
- **Argument never grades essays.** It checks structure, evidence references and origin families, then routes the argument to your rubric review.
- Check the **Coverage** view before using a pack in class: every pack shows its review state, scope, sources, rights notes and diagnostic rules.
- Read [Open decisions & owner actions](docs/DECISIONS.md) and the [preview review pack](docs/review/preview-review-pack.html) before treating any content as classroom-certified.

## For the classroom

- **Classroom Mode** gives a projection-first view of a frozen assignment revision, with manual reveal controls for scaffolds and key hints — and a visible "no student data displayed" badge.
- **Coverage** shows loaded packs, module and engine limits, diagnostic rule inventory and review status.
- Everything stays on the device in use — no class list, no logins, no student accounts, no network calls.
- **Strict Guest Mode (no device writes)** keeps changes in memory for shared school devices.
- A pilot plan, observation notes and feedback questions are in the [classroom pilot kit](docs/CLASSROOM-PILOT.md).

## Screenshots

Real 1280×800 captures of the production build:

| Student Player — chronology check + Lens Evidence Desk | Teacher Studio — catalogue, prepare &amp; freeze, exports |
|---|---|
| ![Student Player showing the chronology ordering activity, scoped check feedback and the Lens Evidence Desk](docs/screenshots/student-player.jpg) | ![Teacher Studio showing the two preview packs, scaffold controls, freeze button and offline export buttons](docs/screenshots/teacher-studio.jpg) |
| **Coverage manifest — review status, rules and limits** | **Classroom Mode — projector view** |
| ![Coverage manifest listing loaded packs, review states, diagnostic rules and declared engine limits](docs/screenshots/coverage.jpg) | ![Classroom Mode showing a frozen activity with manual reveal controls](docs/screenshots/classroom-mode.jpg) |

Regenerate the screenshots with `npm run build`, `npx playwright install chromium` (once) and `npm run capture:screenshots`; `npm run capture:brand` re-renders the hero above and the 1600×900 social preview from those real captures.

## Install &amp; offline

[![Open live app](https://img.shields.io/badge/Open_live_app-v0.1.4-14675F?style=for-the-badge&labelColor=173047)](https://purysho.github.io/Chronicle/)
[![Install PWA](https://img.shields.io/badge/Install_PWA-offline_ready-14675F?style=for-the-badge&labelColor=173047)](https://purysho.github.io/Chronicle/)
[![Windows](https://img.shields.io/badge/Windows-download_.exe-14675F?style=for-the-badge&labelColor=173047&logo=windows&logoColor=white)](https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-Setup.exe)
[![macOS](https://img.shields.io/badge/macOS-download_.dmg-14675F?style=for-the-badge&labelColor=173047&logo=apple&logoColor=white)](https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-mac-arm64.dmg)
[![Linux](https://img.shields.io/badge/Linux-download_.AppImage-14675F?style=for-the-badge&labelColor=173047&logo=linux&logoColor=white)](https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-linux-x64.AppImage)
[![Offline HTML](https://img.shields.io/badge/Offline_HTML-v0.1.4-14675F?style=for-the-badge&labelColor=173047)](https://github.com/purysho/Chronicle/releases/latest/download/Chronicle.html)
[![Checksums](https://img.shields.io/badge/SHA256SUMS.txt-verify-843E36?style=for-the-badge&labelColor=173047)](https://github.com/purysho/Chronicle/releases/latest/download/SHA256SUMS.txt)
[![Source](https://img.shields.io/badge/Source-purysho%2FChronicle-173047?style=for-the-badge&labelColor=173047&logo=github&logoColor=white)](https://github.com/purysho/Chronicle)
[![Fork](https://img.shields.io/badge/Fork-your_own_copy-14675F?style=for-the-badge&labelColor=173047&logo=github&logoColor=white)](https://github.com/purysho/Chronicle/fork)

**Release status.** The badges above and the table below point at the [latest published GitHub Release](https://github.com/purysho/Chronicle/releases/latest). A Release is published only when a `v*` tag matching `package.json` is pushed (see [docs/release.md](docs/release.md)); if a link returns **404**, the `v0.1.4` Release has not been published yet or is still publishing — use the [live web app](https://purysho.github.io/Chronicle/) in the meantime, or build `Chronicle.html` yourself with `npm run build && npm run build:standalone`.

| Option | What you get | First step |
|---|---|---|
| **Live web app (PWA)** — one click | Always-current app; **Install app** in the address bar (Chrome/Edge) or Share → Add to Home Screen (iPhone/iPad). Works offline after the first load. | Open [purysho.github.io/Chronicle](https://purysho.github.io/Chronicle/); the in-app **Install app** button appears whenever the browser offers a one-click install. |
| **Windows installer** — one click | [Chronicle-Setup.exe](https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-Setup.exe) — per-user installer for Windows 10/11 (x64) with Start-menu and desktop shortcuts; no admin prompt. Bundles the offline app, so no browser is needed. **Unsigned.** | Download, then verify it (below). If SmartScreen appears, choose **More info → Run anyway**. |
| **macOS disk image** | [Chronicle-mac-arm64.dmg](https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-mac-arm64.dmg) for Apple silicon, [Chronicle-mac-x64.dmg](https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-mac-x64.dmg) for Intel. Open the DMG and drag Chronicle into Applications. **Unsigned.** | After the first launch is blocked, right-click (or Control-click) **Chronicle → Open**, then confirm **Open** once. |
| **Linux** | [Chronicle-linux-x64.AppImage](https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-linux-x64.AppImage) (portable: make it executable, then double-click) or [Chronicle-linux-x64.deb](https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-linux-x64.deb) (Debian/Ubuntu x64, installs into the applications menu). **Unsigned.** | On Ubuntu 24.04+ the AppImage needs `libfuse2t64`; if it still does not start, install the `.deb` instead. |
| **Offline HTML** — one file | Self-contained `Chronicle.html` with every style and script inlined. Double-click to open; no server, install or network needed. Ideal for a USB stick or shared drive. | Download [Chronicle.html](https://github.com/purysho/Chronicle/releases/latest/download/Chronicle.html) and verify it (below). |
| **Checksums** | [SHA256SUMS.txt](https://github.com/purysho/Chronicle/releases/latest/download/SHA256SUMS.txt) — SHA-256 for every published artifact (web and desktop), generated and re-verified in CI. | Compare before opening a downloaded copy. |
| **GitHub Desktop** | Full source on your computer, editable and runnable locally. | Open the repository in GitHub Desktop via **Help → One-click install & offline use → Open in GitHub Desktop** inside the app, or clone `https://github.com/purysho/Chronicle.git`. |
| **Fork** | Your own copy and URL. | Fork the repo, then enable **Settings → Pages → Source: GitHub Actions** in your fork. |

**The desktop installers are unsigned.** They are built by GitHub Actions on native Windows, macOS and Linux runners from [`electron-builder.yml`](electron-builder.yml) and wrap the exact `Chronicle.html` from the same Release in a minimal Electron shell: the page runs sandboxed with no Node access, no preload script and no network permissions, and external links open in your system browser. No code-signing certificate is configured, so Windows SmartScreen and macOS Gatekeeper will show their standard warning on first launch — that warning is expected for these preview builds, so compare the file's SHA-256 against `SHA256SUMS.txt` first. The installers are **built by the release workflow, not committed**; if a desktop link returns **404**, the matching `v0.1.4` Release has not been published yet. The same filenames appear in [`.github/workflows/release.yml`](.github/workflows/release.yml), [`electron-builder.yml`](electron-builder.yml), [`scripts/build-standalone.mjs`](scripts/build-standalone.mjs), [`scripts/prepare-desktop.mjs`](scripts/prepare-desktop.mjs), [`src/config/release.ts`](src/config/release.ts) (which drives the in-app install panel), this README, [`docs/release.md`](docs/release.md), [`tests/release-contract.test.ts`](tests/release-contract.test.ts) and [`tests/desktop.test.ts`](tests/desktop.test.ts). Run `npm run check:release` to detect drift.

**Verify your download.** Compare the SHA-256 of every downloaded file with its matching line in `SHA256SUMS.txt` from the same Release:

| Platform | Command |
|---|---|
| Windows (PowerShell) | `Get-FileHash .\Chronicle-Setup.exe -Algorithm SHA256` |
| macOS | `shasum -a 256 Chronicle-mac-arm64.dmg` |
| Linux | `sha256sum -c SHA256SUMS.txt` (in a folder holding the downloads and the checksum file) |

> Maintainers: the release workflow runs on `workflow_dispatch` (candidate artifacts only — never a Release) and on `v*` tags (verifies the tag matches `package.json`, refuses to overwrite an existing Release, builds the single-file HTML, builds the desktop installers on Windows, macOS and Linux runners, extends and verifies `SHA256SUMS.txt`, then publishes one Release). See [`docs/release.md`](docs/release.md).

## Everyday use

1. Open the app and choose **Teacher Studio**, **Student Player**, **Classroom**, **Author**, **Coverage** or **Help**.
2. **Teacher Studio:** choose a pack and enquiry, set the scaffold level, freeze the revision, then export offline HTML, print a worksheet, or hand the frozen revision to Student Player or Classroom Mode.
3. **Student Player:** work through the activities. Chronology ordering uses explicit Move Earlier / Move Later buttons (no drag-and-drop needed). Ask for a scaffold hint if you are stuck; probes are optional.
4. **Classroom:** project a frozen revision and reveal guidance only when the class has talked it through.
5. **Coverage:** check pack review status, diagnostic rules, rights notes and declared engine limits before planning a lesson.
6. **Your data:** everything is stored locally in IndexedDB (`chronicle` v1). Export a full backup from **Help** before clearing browser storage or changing device.

## What is inside

| Mode | What you can do |
|---|---|
| **Student Player** | Work through an enquiry's activities: chronology ordering, typed relation links (Atlas), evidence selection with provenance and origin-family checks (Lens), a declared-dimension comparison matrix (Contrast) and an evidence-linked argument builder (Argument). Optional skippable probes, scaffold hints, a persistent Lens Evidence Desk, draft saving and `.chronicle-response.json` export. |
| **Teacher Studio** | Browse the enquiry catalogue, adapt scaffold level, select activities and probes, freeze an immutable SHA-256-hashed revision, export offline HTML / printable worksheet / assignment JSON / response CSV, import and merge student responses, and record rubric review notes. |
| **Classroom** | Projection-first view of a frozen assignment revision with manual reveal controls and no student data displayed. |
| **Author** | Build a private local pack (events, sources, activities) with fail-closed validation (e.g. year zero is rejected) and add it to the local catalogue. |
| **Coverage** | Loaded packs, module coverage, declared engine limits, diagnostic rule inventory and review status. |
| **Help** | Quickstart, scoped-check vocabulary, local storage, backup/restore, Strict Guest Mode, and the one-click install / offline panel. |

### The five modules

- **Chronicle** — BCE/CE interval temporal engine with no year zero, definite separation vs. `may-overlap` / `same-year-point` / `unknown`, and a Kahn cycle check over precedence constraints.
- **Atlas** — typed relationships (`precedes`, `contributes-to`, `enables`, `constrains`, `consequence-of`, `co-occurs-with`, `contrasts-with`, `located-at`, `affiliated-with`). Anti-inference: plausible links that are not encoded as accepted or disallowed are routed to `teacher-review`, never falsely rejected.
- **Lens** — provenance, rights status and origin-family corroboration. A digest or copy derived from the same origin family does not count as independent corroboration.
- **Contrast** — comparison over declared dimensions and significance criteria only; free-text significance is teacher-reviewed.
- **Argument** — structural checks only (claim, minimum evidence references, reasoning, counterpoint, origin-family diversity). No automated essay grading.
- **Intervention (data-only)** — diagnostic rules record observable patterns and optional discriminating probes as *candidates*. Shipped preview rules: `CH-R01`, `CH-R05`, `CH-R10`.

### Determinism and safety

- Pure TypeScript engines with no runtime dependencies and no network calls; canonical sorted-key JSON plus SHA-256 (with a pure-JS fallback) for assignment, pack and response hashes.
- Strict Content-Security-Policy (`connect-src 'self'`, `object-src 'none'`, `frame-src 'none'`, `worker-src 'self'`, `manifest-src 'self'`); the standalone offline HTML uses an even tighter policy with `connect-src 'none'`.
- Service worker caches only same-origin assets; navigations are network-first, hashed assets cache-first, and the cache name changes with every build.
- Data stays on the device: atomic IndexedDB `chronicle` v1 snapshot with one-time migration from legacy `localStorage` keys (kept as a backup), `localStorage` fallback when IndexedDB is unavailable, Strict Guest Mode that writes nothing, prototype-pollution guards on imported JSON, formula-injection neutralisation for CSV, and safe script escaping for HTML exports. Browser storage is not encrypted at rest — use Strict Guest Mode on shared devices.

## Preview status — read this before using it in class

The two bundled packs and their diagnostic rules are **technical preview (draft)** content: original author summaries referencing public archival catalogue IDs, with the product owner's manifest entry explicitly scoped to "Technical preview fixture only (not classroom-certified)". They are **not** reviewed curriculum content and are labelled that way in Teacher Studio, Student Player, Coverage, exports and this README. Independent historical-educator and content-rights review is the main v1.0 blocker.

The printable [preview review pack](docs/review/preview-review-pack.html) gathers both packs — scope, enquiries, activities, rubrics, diagnostic rules with probes, sources with rights status and origin families, claims with limitations — and a sign-off sheet for the reviewers; the [review process](docs/review/README.md) explains what approval changes in `src/content/packs/`.

Open decisions (reviewer appointments, which packs get promoted, content licence, release cadence) and what is needed from the owner first are tracked in [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Development

Requirements: Node.js 20+ (CI uses 22) and npm.

```bash
npm ci                  # or: npm install
npm run dev             # Vite dev server
npm run typecheck       # tsc -p tsconfig.json (strict)
npm test                # Node test runner: core engines, release contract, review pack, standalone build
npm run validate:content
npm run build           # production bundle in dist/ (+ dist/sw.js)
npm run build:standalone # single-file offline HTML → release-artifacts/Chronicle.html
npm run desktop:prepare # copy release-artifacts/Chronicle.html into desktop/app/ for the Electron wrapper
npm run desktop:pack    # electron-builder: unsigned installer for the current OS in desktop-dist/
npm run test:desktop    # Electron smoke test (needs a display; use xvfb-run -a on headless Linux)
npm run check:release   # assert the release contract strings agree across repo files
npm run test:e2e        # Playwright against dist/ served by scripts/serve-dist.mjs (build first)
npm run generate:icons  # regenerate the PNG PWA icons (pure Node)
npm run capture:screenshots # refresh docs/screenshots/*.jpg from the production build
npm run capture:brand   # re-render docs/assets/hero.png + public/icons/social-preview.png from real captures
npm run review:pack     # regenerate docs/review/preview-review-pack.html from src/content
```

The screenshot and brand scripts need Chromium once: `npx playwright install --with-deps chromium`.

Desktop packaging uses Electron 45 and electron-builder 26. `npm run desktop:pack` builds only for the OS you run it on (Windows NSIS installer, macOS DMG, Linux AppImage + `.deb`), and nothing is code-signed. The release workflow builds all three on native GitHub runners instead.

### Project layout

```
desktop/         main.cjs — sandboxed Electron shell that loads the standalone Chronicle.html (no Node access for the page)
electron-builder.yml  desktop packaging targets and installer filenames for Windows, macOS and Linux
build/           icon.png (1024px packaging icon, generated by npm run generate:icons)
src/core/        temporal engine, canonical JSON/SHA-256 hashing, shared types, limits
src/engines/     atlas, lens, contrast, argument
src/learning/    intervention engine (candidate observations, optional probes)
src/content/     pack compiler/validator, registry, preview packs, review pack renderer
src/storage/     IndexedDB backend, legacy migration fallback, repository helpers
src/export/      assignment/response/HTML/CSV export and download helpers
src/pwa/         install + offline-readiness hook
src/app/         React UI (Teacher Studio, Student Player, Classroom, Author, Coverage, Help)
scripts/         serve-dist, icon generator, screenshot + brand capture, content validation, review pack, standalone build, desktop prepare
  templates/     brand.html (README hero 1600×720, social preview 1600×900)
tests/           Node test suites, Playwright e2e spec and Electron desktop smoke test
docs/            decisions, help, release contract, accessibility, pilot kit, content licence
  assets/        hero.png (README hero)
  review/        preview-review-pack.html (generated) + review process
  screenshots/   real 1280×800 captures of the production build
```

### Continuous integration

- **CI** (`.github/workflows/ci.yml`): `npm ci` → typecheck → content validation → release contract check → unit tests → build → standalone build; then a separate job installs Chromium with `npx playwright install --with-deps chromium` and runs `npm run test:e2e` against the production `dist/`, and a `desktop-smoke` job launches the Electron shell under `xvfb-run` and runs `npm run test:desktop`.
- **Deploy GitHub Pages** (`.github/workflows/pages.yml`): builds and deploys `dist/` to <https://purysho.github.io/Chronicle/> from `main`. Repository setting **Pages → Source: GitHub Actions** is a one-time owner action.
- **Release (web + desktop)** (`.github/workflows/release.yml`): on a `v*` tag, builds `Chronicle.html` and `SHA256SUMS.txt`, builds the Windows, macOS and Linux installers on native runners from that same file, extends and verifies the checksums, and publishes one GitHub Release without overwriting an existing one.

## Documentation

- [Teacher & student help](docs/HELP.md) — quick start, scoped checks, privacy, troubleshooting
- [Open decisions & owner actions](docs/DECISIONS.md)
- [Release contract](docs/release.md)
- [Handoff notes & honest limitations](HANDOFF.md)
- [Preview content review pack](docs/review/preview-review-pack.html) — printable pack for history, rights and classroom reviewers (packs, enquiries, rules, probes, sign-off sheet)
- [Review & sign-off process](docs/review/README.md)
- [Classroom pilot kit](docs/CLASSROOM-PILOT.md) — session plan, observation notes and feedback questions
- [Accessibility audit checklist](docs/ACCESSIBILITY.md) — WCAG 2.2 AA status and manual test script
- [Security policy](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## Licence

- **Code:** [MIT](LICENSE).
- **Original educational content** (preview pack summaries, teacher guides, rubrics, diagnostic rule text, glossaries): [CC BY 4.0](docs/CONTENT-LICENCE.md), as a proposed baseline pending owner confirmation (see [ADR-007 in docs/DECISIONS.md](docs/DECISIONS.md)).
- Archival records cited by catalogue ID remain under their own terms; cited identifiers are provenance references, not reproduced documents.

Chronicle is independent software; curriculum and grade references are discovery notes, not endorsements by any examination board, archives service or standards body.

<!-- purysho-education-collection -->
## Purysho education collection

This project is part of the Purysho educational software portfolio, built around teacher control and practical classroom needs. Explore the [classroom tool catalogue](https://purysho.github.io/#tools) or the [developer portfolio](https://github.com/purysho). Consult this repository's own licence, release notes and limitations before deployment.
