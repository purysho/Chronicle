# Chronicle Release Contract (Web + Desktop)

Per `CH-SRS-001` §15.1 and the Purysho shipping playbook. Chronicle is a local-first web app whose primary distribution is the browser (PWA + single offline HTML); it also ships **unsigned desktop installers** for Windows, macOS and Linux built by CI from the same single-file build.

- **Repository:** [`purysho/Chronicle`](https://github.com/purysho/Chronicle)
- **Live web app (PWA):** <https://purysho.github.io/Chronicle/>
- **Version:** `0.1.4` (technical preview — not yet certified classroom-ready)
- **Workflow policy:** `workflow_dispatch` builds candidate artifacts only; only a `v*` tag matching `package.json` publishes a GitHub Release.
- **Refuse overwrite:** Existing tags/releases are never silently overwritten.
- **Signing:** none. No code-signing certificate is configured for any platform; no signature is claimed anywhere.

## Artifacts

### Browser-first (always built)

| Artifact | Purpose |
| --- | --- |
| `Chronicle.html` | Single self-contained offline build: every stylesheet and script is inlined, the icon is embedded as a data URI, and the CSP forbids all network access. Double-click to open — no server, no install, no network. Built by `scripts/build-standalone.mjs` from `dist/`. |
| `SHA256SUMS.txt` | SHA-256 checksum for every published file, generated and re-verified in CI by `release.mjs`. |
| `dist/` | Deployed to GitHub Pages via `.github/workflows/pages.yml` (owner sets Settings → Pages → Source: GitHub Actions once). The service worker `dist/sw.js` caches the app shell for offline use after the first load. |

### Desktop installers (built on native CI runners, unsigned)

All five wrap the **same** `Chronicle.html` produced by the web job (copied into the Electron package by `scripts/prepare-desktop.mjs`); filenames are stable across versions so the `releases/latest/download/...` links never change.

| Artifact | Platform | Notes |
| --- | --- | --- |
| `Chronicle-Setup.exe` | Windows 10/11 x64 | NSIS one-click, per-user install (no admin prompt), Start-menu and desktop shortcuts. Unsigned: SmartScreen may ask you to confirm. |
| `Chronicle-mac-arm64.dmg` | macOS, Apple silicon | Drag-to-Applications disk image. Unsigned: first launch needs right-click → Open. |
| `Chronicle-mac-x64.dmg` | macOS, Intel | Same, for Intel Macs. Unsigned. |
| `Chronicle-linux-x64.AppImage` | Linux x64 | Portable executable (`chmod +x`, then double-click). Needs FUSE 2 (`libfuse2`/`libfuse2t64`); on Ubuntu 24.04+ use the `.deb` if it does not start. |
| `Chronicle-linux-x64.deb` | Debian/Ubuntu x64 | Installs into the applications menu. |

Desktop shell (`desktop/main.cjs`): renderer sandboxed (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, no preload), loads only the bundled file, denies all permission requests except clipboard writes, refuses navigation and `window.open`, and opens `https://` links in the system browser. Packaging is defined in `electron-builder.yml`.

The desktop installers are **built on `windows-latest`, `macos-15-intel` and `ubuntu-latest` runners** in `.github/workflows/release.yml` — they cannot be cross-built reliably from one machine, and they are never committed. The Intel macOS runner is used deliberately: GitHub's arm64 `macos-latest` pool is often capacity-constrained (jobs can sit unacquired for many minutes), and the Intel runner builds both the arm64 and x64 DMGs. The Linux `.deb` step needs `homepage`/`author` in `package.json` and a `linux.maintainer` — both are set.

### Download URLs (always the latest published Release)

- <https://github.com/purysho/Chronicle/releases/latest/download/Chronicle.html>
- <https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-Setup.exe>
- <https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-mac-arm64.dmg>
- <https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-mac-x64.dmg>
- <https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-linux-x64.AppImage>
- <https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-linux-x64.deb>
- <https://github.com/purysho/Chronicle/releases/latest/download/SHA256SUMS.txt>

If a link returns **404**, no `v0.1.4` Release has been published yet (or it is still publishing). Use the live web app in the meantime, or build locally: `npm run build && npm run build:standalone` for `Chronicle.html`, then `npm run desktop:prepare && npm run desktop:pack` on the matching OS for a desktop build.

## Ways to get Chronicle

| Route | What you get | First step |
| --- | --- | --- |
| **Live web app (PWA)** | Always-current app, installable and offline after first load | Open <https://purysho.github.io/Chronicle/>; in Chrome/Edge click the install icon in the address bar (or the in-app **Install app** button when the browser offers it) |
| **Desktop app** | One-click installer for Windows, macOS or Linux (unsigned) | Download the installer for your OS from the latest Release, verify its SHA-256, then run it |
| **Offline HTML** | One file, works from a USB stick or shared drive | Download `Chronicle.html`, double-click, verify its SHA-256 against `SHA256SUMS.txt` |
| **GitHub Desktop** | Full source, editable and runnable locally | Click **Open in GitHub Desktop** in the app's Help → install panel, or clone `https://github.com/purysho/Chronicle.git` |
| **Fork + Pages** | Your own copy and URL | Fork the repo, enable Pages → GitHub Actions in your fork |

## Verify a download

`SHA256SUMS.txt` lists one line per published file (`<hex>  <filename>`). Compare hashes from the **same Release**:

| Platform | Command |
| --- | --- |
| Windows (PowerShell) | `Get-FileHash .\Chronicle-Setup.exe -Algorithm SHA256` |
| macOS | `shasum -a 256 Chronicle-mac-arm64.dmg` |
| Linux | `sha256sum -c SHA256SUMS.txt` (in a folder with the downloads and the checksum file) |

On macOS, an unsigned app downloaded from the internet is quarantined; the first launch must be confirmed with right-click → **Open**. On Windows, SmartScreen shows "Windows protected your PC" until you choose **More info → Run anyway**. Neither warning is bypassed or hidden by this project.

## Release helper (`release.mjs`)

`release.mjs` is the single contract checker; it mirrors [`src/config/release.ts`](../src/config/release.ts) (which drives the in-app install panel).

```sh
node release.mjs --contract            # print artifacts + download URLs
node release.mjs --write-sums DIR      # require Chronicle.html in DIR, write DIR/SHA256SUMS.txt
node release.mjs --append-sums DIR     # add every other file in DIR (desktop installers) to SHA256SUMS.txt
node release.mjs --verify DIR          # re-hash every file listed in SHA256SUMS.txt and check it
node release.mjs --check               # assert README, docs, workflow, config, panel and tests agree
```

`npm run check:release` runs `--check` and is part of CI. The same filenames appear in `.github/workflows/release.yml`, `electron-builder.yml` (as templates), `scripts/build-standalone.mjs`, `scripts/prepare-desktop.mjs`, `src/config/release.ts`, `src/app/components/InstallPanel.tsx`, `README.md`, this file, `tests/release-contract.test.ts` and `tests/desktop.test.ts`.

## Publishing a release (maintainer)

1. Confirm `package.json` `version` (and `APP_VERSION` in `src/config/release.ts`) match — `npm test` fails if they drift. If you bump the version, also run `npm run review:pack` and commit the regenerated review pack.
2. Push a tag: `git tag v0.1.4 && git push origin v0.1.4`.
3. The **Release (web + desktop)** workflow:
   - `web`: verifies the tag, runs typecheck, content validation, unit tests and the contract check, builds `dist/`, writes `Chronicle.html`, writes and verifies `SHA256SUMS.txt`, uploads the `chronicle-web` artifact.
   - `desktop` (matrix: `windows-latest`, `macos-15-intel`, `ubuntu-latest`): downloads `chronicle-web`, runs `node scripts/prepare-desktop.mjs`, runs `electron-builder` for that OS, and uploads the installer(s).
   - `publish` (tags only): downloads every artifact, runs `release.mjs --append-sums` so `SHA256SUMS.txt` covers the desktop installers too, runs `release.mjs --verify`, then creates one GitHub Release. It refuses to overwrite an existing Release.

`workflow_dispatch` runs the whole matrix without publishing — download the `chronicle-web` and `chronicle-desktop-*` workflow artifacts if you need candidate files.

## Desktop smoke test

`npm run test:desktop` (`tests/desktop-smoke.mjs`) launches `desktop/main.cjs` in Electron through Playwright, checks that no Node globals exist in the renderer and no network requests are made, freezes an enquiry, opens Student Player and checks the installer links in Help. It needs a display; on headless Linux run `xvfb-run -a npm run test:desktop` after `npm run build && npm run build:standalone && npm run desktop:prepare`. CI runs it in the `desktop-smoke` job.

## Service worker cache policy

`vite.config.ts` emits `dist/sw.js` at build time with a cache name `chronicle-<version>-<hash>` where `<hash>` covers every shipped file, so users are never stuck on an old build. Navigations are network-first; content-hashed assets are cache-first; cross-origin requests are never intercepted. After you push a change to `src/`, bump `APP_VERSION`/`package.json` when cutting a release so a fresh cache name is guaranteed.
