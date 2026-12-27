# Chronicle Release Contract (Browser-First)

Per `CH-SRS-001` §15.1 and the Purysho shipping playbook. Chronicle is a web app with **no desktop installers**; the release contract is browser-first.

- **Repository:** [`purysho/Chronicle`](https://github.com/purysho/Chronicle)
- **Live web app (PWA):** <https://purysho.github.io/Chronicle/>
- **Version:** `0.1.0` (technical preview — not yet certified classroom-ready)
- **Workflow policy:** `workflow_dispatch` builds candidate artifacts only; only a `v*` tag matching `package.json` publishes a GitHub Release.
- **Refuse overwrite:** Existing tags/releases are never silently overwritten.

## Artifacts

| Artifact | Purpose |
| --- | --- |
| `Chronicle.html` | Single self-contained offline build: every stylesheet and script is inlined, the icon is embedded as a data URI, and the CSP forbids all network access. Double-click to open — no server, no install, no network. Built by `scripts/build-standalone.mjs` from `dist/`. |
| `SHA256SUMS.txt` | SHA-256 checksum for `Chronicle.html`, generated and re-verified in CI by `release.mjs`. |
| `dist/` | Deployed to GitHub Pages via `.github/workflows/pages.yml` (owner sets Settings → Pages → Source: GitHub Actions once). The service worker `dist/sw.js` caches the app shell for offline use after the first load. |

Download URLs (always the latest published Release):

- <https://github.com/purysho/Chronicle/releases/latest/download/Chronicle.html>
- <https://github.com/purysho/Chronicle/releases/latest/download/SHA256SUMS.txt>

If a link returns **404**, no `v0.1.0` Release has been published yet (or it is still publishing). Use the live web app in the meantime, or build `Chronicle.html` locally with `npm run build && npm run build:standalone`.

## Four ways to get Chronicle

| Route | What you get | First step |
| --- | --- | --- |
| **Live web app (PWA)** | Always-current app, installable and offline after first load | Open <https://purysho.github.io/Chronicle/>; in Chrome/Edge click the install icon in the address bar (or the in-app **Install app** button when the browser offers it) |
| **Offline HTML** | One file, works from a USB stick or shared drive | Download `Chronicle.html`, double-click, verify its SHA-256 against `SHA256SUMS.txt` |
| **GitHub Desktop** | Full source, editable and runnable locally | Click **Open in GitHub Desktop** in the app's Help → install panel, or clone `https://github.com/purysho/Chronicle.git` |
| **Fork + Pages** | Your own copy and URL | Fork the repo, enable Pages → GitHub Actions in your fork |

There are **no signed installers and no desktop builds** in v0.1.0. Nothing in the app claims otherwise.

## Verify a download

`SHA256SUMS.txt` lists one line per artifact (`<hex>  <filename>`). Compare hashes from the **same Release**:

| Platform | Command |
| --- | --- |
| Windows (PowerShell) | `Get-FileHash .\Chronicle.html -Algorithm SHA256` |
| macOS | `shasum -a 256 Chronicle.html` |
| Linux | `sha256sum -c SHA256SUMS.txt` (in a folder with both files) |

## Release helper (`release.mjs`)

`release.mjs` is the single contract checker; it mirrors [`src/config/release.ts`](../src/config/release.ts) (which drives the in-app install panel).

```sh
node release.mjs --contract            # print artifacts + download URLs
node release.mjs --write-sums DIR      # require Chronicle.html in DIR, write DIR/SHA256SUMS.txt
node release.mjs --verify DIR          # re-hash Chronicle.html and check SHA256SUMS.txt
node release.mjs --check               # assert README, docs, workflow, config, panel and tests agree
```

`npm run check:release` runs `--check` and is part of CI. The same filenames appear in `.github/workflows/release.yml`, `scripts/build-standalone.mjs`, `src/config/release.ts`, `src/app/components/InstallPanel.tsx`, `README.md`, this file and `tests/release-contract.test.ts`.

## Publishing a release (maintainer)

1. Confirm `package.json` `version` (and `APP_VERSION` in `src/config/release.ts`) match — `npm test` fails if they drift.
2. Push a tag: `git tag v0.1.0 && git push origin v0.1.0`.
3. The **Release (browser-first)** workflow verifies the tag, runs typecheck, content validation, unit tests and the contract check, builds `dist/`, writes `release-artifacts/Chronicle.html`, then `release-artifacts/SHA256SUMS.txt`, verifies the checksum, and creates the GitHub Release. It refuses to overwrite an existing Release.

`workflow_dispatch` runs the same build without publishing — upload the `chronicle-release-artifacts` workflow artifact if you need a candidate file.

## Service worker cache policy

`vite.config.ts` emits `dist/sw.js` at build time with a cache name `chronicle-<version>-<hash>` where `<hash>` covers every shipped file, so users are never stuck on an old build. Navigations are network-first; content-hashed assets are cache-first; cross-origin requests are never intercepted. After you push a change to `src/`, bump `APP_VERSION`/`package.json` when cutting a release so a fresh cache name is guaranteed.
