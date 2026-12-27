import { useState } from 'react';
import {
  APP_VERSION,
  CHECKSUMS_FILENAME,
  CLONE_URL,
  FORK_URL,
  GITHUB_DESKTOP_URL,
  LIVE_URL,
  REPO_URL,
  releaseDownloadUrl,
} from '../../config/release.ts';
import type { PwaInstallState } from '../../pwa/usePwaInstall.ts';

interface InstallPanelProps {
  pwa: PwaInstallState;
}

/**
 * In-app one-click install & offline panel.
 * Uses the exact same release contract as src/config/release.ts, release.mjs,
 * .github/workflows/release.yml, README badges and tests/release-contract.test.ts.
 */
export function InstallPanel({ pwa }: InstallPanelProps) {
  const [status, setStatus] = useState<string | null>(null);

  async function handleInstall() {
    const outcome = await pwa.promptInstall();
    if (outcome === 'accepted') {
      setStatus('Chronicle installed — open it from your apps, dock or home screen.');
    } else if (outcome === 'dismissed') {
      setStatus('Install dismissed. You can install any time from the browser address bar.');
    } else {
      setStatus('One-click install is not available in this browser session (already installed, or unsupported).');
    }
  }

  async function handleCopyClone() {
    try {
      await navigator.clipboard.writeText(`git clone ${CLONE_URL}`);
      setStatus('Clone command copied to clipboard.');
    } catch {
      setStatus(`Clone with: git clone ${CLONE_URL}`);
    }
  }

  return (
    <section className="card stack-md" aria-label="Install Chronicle and use it offline">
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <h2>One-click install &amp; offline use (v{APP_VERSION})</h2>
          <p className="small muted" style={{ marginBottom: 0 }}>
            Install as a Progressive Web App, download the single-file offline HTML, or open the source in GitHub Desktop.
          </p>
        </div>
        <span className="badge badge-accent">Technical preview · published from GitHub Releases</span>
      </div>

      <div className="callout callout-teal small" role="status">
        <strong>Offline cache:</strong>{' '}
        {pwa.offlineReady
          ? 'Cached on this device — Chronicle keeps working offline after the first load.'
          : 'Not cached yet in this session. Open the live site over HTTPS or localhost once and the service worker caches the app shell for offline use.'}{' '}
        <strong>Network:</strong> {pwa.online ? 'online.' : 'offline — cached pages remain available.'}
      </div>

      <div className="btn-row">
        {pwa.installed ? (
          <span className="badge badge-teal">✓ Installed on this device</span>
        ) : pwa.canInstall ? (
          <button type="button" className="btn btn-primary" onClick={() => void handleInstall()}>
            Install Chronicle app
          </button>
        ) : (
          <span className="small muted">
            <strong>Install app:</strong> in Chrome or Edge click the Install icon in the address bar; on iPhone or iPad use
            Share → Add to Home Screen.
          </span>
        )}

        <a className="btn btn-teal" href={LIVE_URL} target="_blank" rel="noopener noreferrer">
          Open live web app
        </a>
        <a
          className="btn"
          href={releaseDownloadUrl('Chronicle.html')}
          target="_blank"
          rel="noopener noreferrer"
          title="Single-file offline HTML from the latest published GitHub Release"
        >
          Download offline HTML
        </a>
        <a
          className="btn"
          href={releaseDownloadUrl(CHECKSUMS_FILENAME)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {CHECKSUMS_FILENAME}
        </a>
      </div>

      <div className="stack-sm" aria-label="Desktop installers">
        <p className="small" style={{ marginBottom: 0 }}>
          <strong>Desktop apps (Windows, macOS, Linux).</strong> One-click installers that bundle the same offline{' '}
          <code>Chronicle.html</code>. They are <strong>unsigned</strong> builds made by GitHub Actions on each platform:
          Windows SmartScreen may ask you to confirm, and macOS needs right-click → Open on first launch. No account,
          telemetry or network access is added.
        </p>
        <div className="btn-row">
          <a className="btn" href={releaseDownloadUrl('Chronicle-Setup.exe')} target="_blank" rel="noopener noreferrer">
            Windows installer (.exe)
          </a>
          <a className="btn" href={releaseDownloadUrl('Chronicle-mac-arm64.dmg')} target="_blank" rel="noopener noreferrer">
            macOS Apple silicon (.dmg)
          </a>
          <a className="btn" href={releaseDownloadUrl('Chronicle-mac-x64.dmg')} target="_blank" rel="noopener noreferrer">
            macOS Intel (.dmg)
          </a>
        </div>
        <div className="btn-row">
          <a
            className="btn"
            href={releaseDownloadUrl('Chronicle-linux-x64.AppImage')}
            target="_blank"
            rel="noopener noreferrer"
          >
            Linux AppImage
          </a>
          <a className="btn" href={releaseDownloadUrl('Chronicle-linux-x64.deb')} target="_blank" rel="noopener noreferrer">
            Linux .deb package
          </a>
        </div>
      </div>

      <div className="btn-row">
        <a className="btn" href={GITHUB_DESKTOP_URL}>
          Open in GitHub Desktop
        </a>
        <a className="btn" href={FORK_URL} target="_blank" rel="noopener noreferrer">
          Fork on GitHub
        </a>
        <button type="button" className="btn" onClick={() => void handleCopyClone()}>
          Copy git clone command
        </button>
        <a className="btn" href={REPO_URL} target="_blank" rel="noopener noreferrer">
          View source on GitHub
        </a>
      </div>

      {status && (
        <div className="callout callout-teal small" role="status">
          {status}
        </div>
      )}

      <p className="small muted" style={{ marginBottom: 0 }}>
        <strong>Release status.</strong> Download links point at the{' '}
        <a href={`${REPO_URL}/releases/latest`} target="_blank" rel="noopener noreferrer">
          latest published GitHub Release
        </a>{' '}
        and the same filenames are verified by <code>npm run check:release</code>. If a link returns 404, the release may
        still be publishing or that asset is missing — the live web app works offline in the meantime. <code>Chronicle.html</code>{' '}
        is a single self-contained file: double-click to open it, no server or network needed. No code signature is claimed
        for any download; compare every file's SHA-256 with <code>{CHECKSUMS_FILENAME}</code> from the same Release before
        opening it.
      </p>
    </section>
  );
}
