/**
 * Single source of truth for the Chronicle release contract: the browser-first
 * artifacts plus the optional desktop installers built by CI.
 * Mirrored by: .github/workflows/release.yml, electron-builder.yml, release.mjs,
 * docs/release.md, README.md (download badges) and tests/release-contract.test.ts.
 */
export const APP_VERSION = '0.1.0';
export const APP_NAME = 'Chronicle';
export const REPO_SLUG = 'purysho/Chronicle';
export const REPO_URL = `https://github.com/${REPO_SLUG}`;
export const LIVE_URL = 'https://purysho.github.io/Chronicle/';
export const RELEASES_LATEST_URL = `${REPO_URL}/releases/latest/download`;
export const FORK_URL = `${REPO_URL}/fork`;
export const ISSUES_URL = `${REPO_URL}/issues`;
export const CLONE_URL = `${REPO_URL}.git`;
export const GITHUB_DESKTOP_URL = `x-github-client://openRepo/${REPO_URL}`;

export interface ArtifactDef {
  id: string;
  label: string;
  filename: string;
  note: string;
}

export const ARTIFACTS: ArtifactDef[] = [
  {
    id: 'offline-html',
    label: 'Chronicle offline HTML (single file)',
    filename: 'Chronicle.html',
    note: 'Self-contained offline build with inlined styles and scripts — double-click to open, no server or network needed.',
  },
];

/**
 * Unsigned desktop installers, built on native Windows, macOS and Linux runners
 * by .github/workflows/release.yml from electron-builder.yml. They wrap the
 * same single-file Chronicle.html as the web build. Filenames are stable across
 * versions so `releases/latest/download/<filename>` links keep working.
 */
export const DESKTOP_ARTIFACTS: ArtifactDef[] = [
  {
    id: 'windows-x64',
    label: 'Windows installer (x64)',
    filename: 'Chronicle-Setup.exe',
    note: 'One-click per-user installer for Windows 10/11 (x64). Unsigned: SmartScreen may ask you to confirm.',
  },
  {
    id: 'macos-arm64',
    label: 'macOS disc image (Apple silicon)',
    filename: 'Chronicle-mac-arm64.dmg',
    note: 'Disk image for M-series Macs. Unsigned: first launch needs right-click, then Open.',
  },
  {
    id: 'macos-x64',
    label: 'macOS disc image (Intel)',
    filename: 'Chronicle-mac-x64.dmg',
    note: 'Disk image for Intel Macs. Unsigned: first launch needs right-click, then Open.',
  },
  {
    id: 'linux-appimage',
    label: 'Linux AppImage (x64)',
    filename: 'Chronicle-linux-x64.AppImage',
    note: 'Portable executable for x64 Linux. Make it executable, then double-click. Unsigned.',
  },
  {
    id: 'linux-deb',
    label: 'Linux Debian package (x64)',
    filename: 'Chronicle-linux-x64.deb',
    note: 'Installs for Debian/Ubuntu x64 through the system package installer. Unsigned.',
  },
];

export const CHECKSUMS_FILENAME = 'SHA256SUMS.txt';
export const ALL_RELEASE_FILENAMES: string[] = [
  ...ARTIFACTS.map((a) => a.filename),
  ...DESKTOP_ARTIFACTS.map((a) => a.filename),
  CHECKSUMS_FILENAME,
];

export function releaseDownloadUrl(filename: string): string {
  return `${RELEASES_LATEST_URL}/${filename}`;
}
