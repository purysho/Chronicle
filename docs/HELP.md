# Chronicle Teacher & Student Help

Chronicle is a free, local-first historical reasoning environment. There are no accounts, no network calls and no student data on any server. Everything below works offline once the app has loaded once (or from the single-file `Chronicle.html`).

## Getting started

1. **Live web app (PWA):** open <https://purysho.github.io/Chronicle/>. In Chrome or Edge, click the install icon in the address bar (or the in-app **Install app** button if it appears) to install it as an app. It keeps working offline after the first load.
2. **Desktop app (Windows, macOS, Linux):** download the installer for your computer from the latest GitHub Release (`Chronicle-Setup.exe`, `Chronicle-mac-arm64.dmg` / `Chronicle-mac-x64.dmg`, `Chronicle-linux-x64.AppImage` / `Chronicle-linux-x64.deb`), verify it against `SHA256SUMS.txt`, then run it. The desktop apps bundle the same offline app and are **unsigned**, so Windows SmartScreen and macOS Gatekeeper ask you to confirm the first launch.
3. **Offline HTML:** download `Chronicle.html` from the latest GitHub Release, verify it against `SHA256SUMS.txt`, and double-click it. No server needed.
4. **Inside the app:** the top bar switches between **Teacher Studio**, **Student Player**, **Classroom**, **Author**, **Coverage** and **Help**.

## Teacher workflow

1. Open **Teacher Studio** and choose `CH-P001` (British parliamentary suffrage, 1832–1928) or `CH-P002` (US constitutional founding, 1777–1791). Both are technical preview drafts.
2. Pick an enquiry, choose a scaffold level (**Guided**, **Partially structured**, or **Independent**), and tick the activities and probes you want.
3. Click **Freeze & validate revision**. Chronicle compiles the assignment and returns an immutable SHA-256 hash — the same revision always produces the same hash, so a class shares one paper.
4. From the frozen assignment you can:
   - **Open Student Player** to try it as a learner,
   - **Project in Classroom Mode** for whole-class projection,
   - **Export offline HTML** for a self-contained assignment file,
   - **Print worksheet** for paper,
   - export `.chronicle-assignment.json` for another Chronicle device.
5. Collect student `.chronicle-response.json` files through your school's approved channel, then import them under **Teacher Studio → Response review**. Duplicate IDs merge; add your rubric review notes there.

### What the scoped checks mean

| Label | Meaning |
|---|---|
| **✓ Supported** | Consistent with the declared evidence and task scope. |
| **! Conflict** | Contradicts a hard constraint, e.g. a later event marked as a prior cause, or a disallowed link. |
| **~ Ambiguous / overlap** | Dates overlap or the evidence is uncertain — not automatically wrong. |
| **○ Insufficient** | Not enough evidence selected or declared. |
| **□ Structure check** | Argument structure only (claim, evidence count, reasoning, counterpoint, origin-family diversity). Never an essay grade. |
| **✎ Teacher review** | A plausible claim or link the pack does not encode. Always routed to a human. |
| **× Invalid input** | The input cannot be checked (e.g. year zero, missing fields). |

### Diagnostic rules and probes

Diagnostic rules (for example `CH-R01`, `CH-R05`, `CH-R10`) look for observable patterns and propose a **candidate** explanation with alternatives. A probe is offered only when it can discriminate, is clearly optional, can be skipped, and never blocks progress. Nothing is recorded as a permanent student label.

## Student workflow

1. Open the assignment in **Student Player** (or an offline HTML assignment file).
2. Optional: set a display alias — do not use your real name.
3. Work through the activities in order: chronology ordering, relation links, evidence lens, comparison matrix, argument builder.
4. Use the **Lens Evidence Desk** on the right to read sources, provenance notes and origin families, and to insert an evidence fragment into the current activity.
5. Use **Reveal scaffold / key hint** if you are stuck. Probes are optional.
6. Export your `.chronicle-response.json` when you are finished (or if your teacher asks for it).

Chronology ordering does not need drag-and-drop: use **Move Earlier** / **Move Later**.

## Classroom Mode

Project a frozen revision for the whole class. The screen shows a "No student data displayed" badge; guidance and key hints are revealed only when you press **Reveal scaffold / key hint**.

## Author (private packs)

**Author** builds a private local pack from a simple form (events, sources, activities). Validation is fail-closed: invalid input such as year `0` is rejected with an explanation. Private packs stay in this browser and appear in Teacher Studio's catalogue alongside the bundled previews.

## Coverage

**Coverage** lists loaded packs, their review status, scope, sources, rights notes, diagnostic rules and the declared limits of each engine. Check it before planning a lesson around a pack.

## Local storage, privacy and shared devices

- Data is stored on this device in IndexedDB (`chronicle` v1). Legacy `localStorage` records migrate automatically and are kept as a backup.
- **Help → Export full local backup** downloads a single JSON file with private packs, frozen assignments, imported responses, drafts and settings. **Restore backup JSON** validates the file before replacing anything.
- **Clear all local data** asks for confirmation and then removes IndexedDB and legacy `localStorage` records.
- **Strict Guest Mode (no device writes)** keeps new changes in memory only — ideal for shared school devices. Export anything you need before closing the tab.
- No accounts, cookies for tracking, analytics, remote fonts or external API calls. Browser storage is not encrypted at rest.

## Install & offline (Help panel)

The bottom of **Help** has the one-click install and offline panel: install as a PWA, open the live site, download the Windows, macOS (Apple silicon / Intel) and Linux (AppImage / `.deb`) installers, download `Chronicle.html` / `SHA256SUMS.txt` (all release links return 404 until the `v0.1.4` Release is published), open the source in GitHub Desktop, fork, or copy the `git clone` command. The desktop installers are unsigned builds produced by GitHub Actions; nothing on the page is code-signed.

## Troubleshooting

| Problem | What to do |
|---|---|
| The install button does not appear | Install prompts appear only in Chromium-based browsers over HTTPS (or localhost). Use the address-bar install icon, or Share → Add to Home Screen on iPhone/iPad, or `Chronicle.html`. |
| A download link returns 404 | The `v0.1.4` Release has not been published yet (or it is still publishing). Use the live web app, build `Chronicle.html` locally with `npm run build && npm run build:standalone`, or build a desktop installer on your own computer with `npm run desktop:prepare && npm run desktop:pack`. |
| Windows shows "Windows protected your PC" when I run `Chronicle-Setup.exe` | The installer is unsigned. Compare its SHA-256 with `SHA256SUMS.txt` from the same Release, then choose **More info → Run anyway**. |
| macOS says Chronicle cannot be opened or is damaged | The app is unsigned and quarantined. Right-click (Control-click) **Chronicle → Open**, confirm **Open**, or allow it in **System Settings → Privacy & Security**. |
| The Linux AppImage does not start | On Ubuntu 24.04+ install `libfuse2t64` (or `libfuse2` on 22.04), or use the `.deb` package instead, which installs into the applications menu. |
| Does the desktop app send anything to the network? | No. It loads the bundled `Chronicle.html` with no Node access and no network permissions; its content security policy sets `connect-src 'none'`. Links you click open in your normal browser. |
| Nothing is saved between sessions | Check that **Strict Guest Mode** is off in Help, and that the browser is not clearing site data in private/incognito mode. |
| An imported response is rejected | It failed validation (wrong `kind`, missing fields, or a dangerous key). Export a fresh response from Student Player and try again. |
| The app looks unstyled after copying files | Use `npm run build` and serve `dist/` (or open `Chronicle.html`), not the source `index.html`. |
| Offline use after the first load fails | The service worker only registers over HTTPS or localhost. On a school network that blocks service workers, use `Chronicle.html`. |
