import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ALL_RELEASE_FILENAMES,
  APP_VERSION,
  ARTIFACTS,
  CHECKSUMS_FILENAME,
  DESKTOP_ARTIFACTS,
  releaseDownloadUrl,
} from '../src/config/release.ts';

const root = process.cwd();

test('release contract: APP_VERSION matches package.json', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as { version: string };
  assert.equal(APP_VERSION, pkg.version);
});

test('release contract: browser-first and desktop artifact names are pinned', () => {
  // Literal filenames are part of the contract checked by `node release.mjs --check`.
  assert.deepEqual(
    ARTIFACTS.map((a) => a.filename),
    ['Chronicle.html'],
  );
  assert.deepEqual(
    DESKTOP_ARTIFACTS.map((a) => a.filename),
    [
      'Chronicle-Setup.exe',
      'Chronicle-mac-arm64.dmg',
      'Chronicle-mac-x64.dmg',
      'Chronicle-linux-x64.AppImage',
      'Chronicle-linux-x64.deb',
    ],
  );
  assert.equal(CHECKSUMS_FILENAME, 'SHA256SUMS.txt');
  assert.deepEqual(ALL_RELEASE_FILENAMES, [
    'Chronicle.html',
    'Chronicle-Setup.exe',
    'Chronicle-mac-arm64.dmg',
    'Chronicle-mac-x64.dmg',
    'Chronicle-linux-x64.AppImage',
    'Chronicle-linux-x64.deb',
    'SHA256SUMS.txt',
  ]);
  assert.equal(
    releaseDownloadUrl('Chronicle.html'),
    'https://github.com/purysho/Chronicle/releases/latest/download/Chronicle.html',
  );
  assert.equal(
    releaseDownloadUrl('Chronicle-Setup.exe'),
    'https://github.com/purysho/Chronicle/releases/latest/download/Chronicle-Setup.exe',
  );
});

test('release contract: README, workflow and docs reference every artifact filename', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/release.yml'), 'utf8');
  const doc = fs.readFileSync(path.join(root, 'docs/release.md'), 'utf8');
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');

  for (const filename of ALL_RELEASE_FILENAMES) {
    assert.ok(workflow.includes(filename), `release.yml missing ${filename}`);
    assert.ok(doc.includes(filename), `docs/release.md missing ${filename}`);
    assert.ok(readme.includes(`releases/latest/download/${filename}`), `README.md missing download URL for ${filename}`);
  }
});

test('release contract: release.mjs --check passes', () => {
  const res = spawnSync(process.execPath, [path.join(root, 'release.mjs'), '--check'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.match(res.stdout, /Release contract check/);
});
