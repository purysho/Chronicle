# Security Policy

Chronicle is a zero-backend, local-first web application. There is no server, no account system and no student data stored by the project.

## Built-in safeguards

- **Content Security Policy.** The hosted app sends `default-src 'self'; script-src 'self'; ... connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'self'`. The standalone `Chronicle.html` uses a stricter policy: `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; ...`.
- **No network traffic after load.** No analytics, cookies, remote fonts or external API calls. The service worker ignores cross-origin requests and only caches same-origin assets.
- **Local-only storage.** IndexedDB (`chronicle` v1) with a `localStorage` fallback and Strict Guest Mode (`guestNoWrite`) that writes nothing to the device. Browser storage is not encrypted at rest; use Strict Guest Mode on shared devices.
- **Safe imports and exports.** Prototype-pollution key guards on imported JSON backups, packs and response bundles (`hasDangerousKey`); formula-injection neutralisation for CSV exports (`escapeCsvCell`); safe JSON escaping for script-embedded assignment HTML (`safeJsonForScriptTag`); size limits (`CHRONICLE_LIMITS`).
- **No remote code.** The app ships no third-party runtime scripts and loads nothing from a CDN.
- **Desktop shell.** The optional Electron apps (`desktop/main.cjs`, built from `electron-builder.yml`) load the same standalone `Chronicle.html` with `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` and no preload script. The renderer is given no Node access and no permission except clipboard writes; navigation and `window.open` are refused, and only `https:` links are handed to the system browser. The bundled page keeps its `connect-src 'none'` CSP. The installers are unsigned — verify downloads against `SHA256SUMS.txt` from the same Release.

## Reporting a vulnerability

- Open a private **security advisory** on GitHub (<https://github.com/purysho/Chronicle/security/advisories/new>) or contact the maintainer directly through the repository profile. Do not open a public issue for an exploitable problem.
- Include the affected version (`v0.1.0`), the route or file, and reproduction steps.
- **Do not include student personal data, real names, backups or other people's credentials** in a report. Redact or use synthetic data.
- This is a volunteer preview project: no response-time SLA is claimed, but reports will be acknowledged and recorded in `CHANGELOG.md` once fixed.

## Scope

In scope: the application source in `src/`, the build and release scripts in `scripts/` and `release.mjs`, the GitHub workflows, and the generated `Chronicle.html`. Out of scope: vulnerabilities in the browser or operating system, issues that require a compromised device, and content-accuracy disputes (use the **Content review** issue template instead).
