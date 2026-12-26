/**
 * Single source of truth for the Chronicle browser-first release contract.
 * Mirrored by: .github/workflows/release.yml, docs/release.md, README.md,
 * and tests/release-contract.test.ts.
 */
export const APP_VERSION = '0.1.0';
export const APP_NAME = 'Chronicle';
export const REPO_SLUG = 'purysho/Chronicle';
export const REPO_URL = `https://github.com/${REPO_SLUG}`;
export const LIVE_URL = 'https://purysho.github.io/Chronicle/';
export const RELEASES_LATEST_URL = `${REPO_URL}/releases/latest/download`;

export interface ArtifactDef {
  id: string;
  label: string;
  filename: string;
  note: string;
}

export const ARTIFACTS: ArtifactDef[] = [
  {
    id: 'standalone-html',
    label: 'Browser-first release snapshot',
    filename: 'Chronicle.html',
    note: 'Single built HTML snapshot of dist/index.html for offline preview and archiving.',
  },
];

export const CHECKSUMS_FILENAME = 'SHA256SUMS.txt';
export const ALL_RELEASE_FILENAMES: string[] = [
  ...ARTIFACTS.map((a) => a.filename),
  CHECKSUMS_FILENAME,
];

export function releaseDownloadUrl(filename: string): string {
  return `${RELEASES_LATEST_URL}/${filename}`;
}
