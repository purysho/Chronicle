#!/usr/bin/env node
/**
 * Chronicle release artifact contract helper (node release.mjs <mode> [dir])
 *
 *   --contract        print the artifacts + SHA256SUMS.txt and their URLs (default)
 *   --write-sums DIR  require Chronicle.html in DIR and write DIR/SHA256SUMS.txt
 *   --append-sums DIR add every other file in DIR (desktop installers) to DIR/SHA256SUMS.txt
 *   --verify DIR      re-hash every file listed in DIR/SHA256SUMS.txt against it
 *   --check           assert the contract strings agree across repo files
 *
 * Mirrors src/config/release.ts. No network access; never uploads anything.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

export const ARTIFACTS = ['Chronicle.html'];
export const DESKTOP_ARTIFACTS = [
  'Chronicle-Setup.exe',
  'Chronicle-mac-arm64.dmg',
  'Chronicle-mac-x64.dmg',
  'Chronicle-linux-x64.AppImage',
  'Chronicle-linux-x64.deb',
];
export const CHECKSUMS = 'SHA256SUMS.txt';
const REPO_SLUG = 'purysho/Chronicle';
const REPO_URL = `https://github.com/${REPO_SLUG}`;
export const DOWNLOAD_BASE = `${REPO_URL}/releases/latest/download`;

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function printContract() {
  const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
  console.log(`Chronicle release contract (v${version})`);
  for (const name of [...ARTIFACTS, ...DESKTOP_ARTIFACTS, CHECKSUMS]) {
    console.log(`  ${name.padEnd(28)} ${DOWNLOAD_BASE}/${name}`);
  }
  console.log('  workflow_dispatch = artifacts only; pushing a matching v* tag publishes the Release.');
  console.log('  Desktop installers are unsigned builds produced on native CI runners.');
}

function appendSums(dir) {
  const sumsFile = path.join(dir, CHECKSUMS);
  if (!fs.existsSync(sumsFile)) {
    console.error(`Cannot append checksums: missing ${sumsFile} (run --write-sums first)`);
    process.exit(1);
  }
  const lines = fs
    .readFileSync(sumsFile, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const listed = new Set();
  for (const line of lines) {
    const match = /^([0-9a-f]{64})\s+\*?(.+)$/.exec(line);
    if (match) listed.add(match[2]);
  }
  const extras = fs
    .readdirSync(dir)
    .filter((name) => name !== CHECKSUMS && fs.statSync(path.join(dir, name)).isFile())
    .filter((name) => !listed.has(name))
    .sort();
  for (const name of extras) {
    lines.push(`${sha256File(path.join(dir, name))}  ${name}`);
    listed.add(name);
  }
  fs.writeFileSync(sumsFile, `${lines.join('\n')}\n`, 'utf8');
  console.log(`Updated ${path.join(dir, CHECKSUMS)} (+${extras.length} file(s), ${listed.size} total)`);
}

function writeSums(dir) {
  const missing = ARTIFACTS.filter((name) => !fs.existsSync(path.join(dir, name)));
  if (missing.length > 0) {
    console.error(`Cannot write ${CHECKSUMS}: missing ${missing.join(', ')} in ${dir}`);
    process.exit(1);
  }
  const lines = ARTIFACTS.map((name) => `${sha256File(path.join(dir, name))}  ${name}`);
  fs.writeFileSync(path.join(dir, CHECKSUMS), `${lines.join('\n')}\n`, 'utf8');
  console.log(`Wrote ${path.join(dir, CHECKSUMS)} (${ARTIFACTS.length} file${ARTIFACTS.length === 1 ? '' : 's'})`);
}

function verifySums(dir) {
  const sumsFile = path.join(dir, CHECKSUMS);
  if (!fs.existsSync(sumsFile)) {
    console.error(`Missing ${sumsFile}`);
    process.exit(1);
  }
  const entries = fs
    .readFileSync(sumsFile, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = /^([0-9a-f]{64})\s+\*?(.+)$/.exec(line);
      return match ? { hash: match[1], name: match[2] } : null;
    });
  if (entries.some((e) => e === null)) {
    console.error(`${CHECKSUMS} contains a malformed line`);
    process.exit(1);
  }
  // Every browser artifact is required; desktop installers listed in the same
  // file (added by --append-sums in the publish job) are verified too.
  const names = entries.map((e) => e.name);
  const missingRequired = ARTIFACTS.filter((name) => !names.includes(name));
  if (missingRequired.length > 0) {
    console.error(`${CHECKSUMS} must list: ${missingRequired.join(', ')}`);
    process.exit(1);
  }
  let failed = 0;
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (!fs.existsSync(file)) {
      console.error(`MISSING ${entry.name}`);
      failed += 1;
      continue;
    }
    const actual = sha256File(file);
    if (actual !== entry.hash) {
      console.error(`MISMATCH ${entry.name}`);
      failed += 1;
    } else {
      console.log(`OK ${entry.name} ${actual.slice(0, 12)}…`);
    }
  }
  if (failed > 0) {
    console.error(`Checksum verification failed for ${failed} file(s).`);
    process.exit(1);
  }
  console.log(`All ${entries.length} checksum${entries.length === 1 ? '' : 's'} verified in ${dir}`);
}

function checkContract() {
  const files = {
    '.github/workflows/release.yml': [
      'scripts/build-standalone.mjs',
      'scripts/prepare-desktop.mjs',
      'release.mjs',
      ...ARTIFACTS,
      ...DESKTOP_ARTIFACTS,
      CHECKSUMS,
    ],
    'README.md': [...ARTIFACTS, ...DESKTOP_ARTIFACTS, CHECKSUMS].map((name) => `releases/latest/download/${name}`),
    'docs/release.md': [...ARTIFACTS, ...DESKTOP_ARTIFACTS, CHECKSUMS],
    'src/config/release.ts': [...ARTIFACTS, ...DESKTOP_ARTIFACTS].map((name) => `'${name}'`).concat(`'${CHECKSUMS}'`),
    'src/app/components/InstallPanel.tsx': [...ARTIFACTS, ...DESKTOP_ARTIFACTS]
      .map((name) => `'${name}'`)
      .concat('CHECKSUMS_FILENAME'),
    'tests/release-contract.test.ts': [...ARTIFACTS, ...DESKTOP_ARTIFACTS, CHECKSUMS].map((name) => `'${name}'`),
  };
  const missing = [];
  for (const [rel, needles] of Object.entries(files)) {
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) {
      missing.push(`${rel} (file missing)`);
      continue;
    }
    const text = fs.readFileSync(file, 'utf8');
    for (const needle of needles) {
      if (!text.includes(needle)) missing.push(`${rel} is missing "${needle}"`);
    }
  }
  if (missing.length > 0) {
    console.error('Release contract drift detected:');
    for (const m of missing) console.error(`  - ${m}`);
    process.exit(1);
  }
  console.log(
    `Release contract check: ${ARTIFACTS.length} browser artifact(s), ${DESKTOP_ARTIFACTS.length} desktop installer(s) and ${CHECKSUMS} referenced consistently.`,
  );
}

const [mode = '--contract', dir = 'release-artifacts'] = process.argv.slice(2);
if (mode === '--contract') printContract();
else if (mode === '--write-sums') writeSums(dir);
else if (mode === '--append-sums') appendSums(dir);
else if (mode === '--verify') verifySums(dir);
else if (mode === '--check') checkContract();
else {
  console.error(`Unknown mode "${mode}". Use --contract, --write-sums DIR, --append-sums DIR, --verify DIR or --check.`);
  process.exit(2);
}
