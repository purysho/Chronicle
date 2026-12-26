import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ALL_RELEASE_FILENAMES, APP_VERSION, ARTIFACTS, CHECKSUMS_FILENAME } from '../src/config/release.ts';

const root = process.cwd();

test('release contract: APP_VERSION matches package.json', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as { version: string };
  assert.equal(APP_VERSION, pkg.version);
});

test('release contract: workflow and docs reference every artifact filename', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/release.yml'), 'utf8');
  const doc = fs.readFileSync(path.join(root, 'docs/release.md'), 'utf8');

  assert.ok(ARTIFACTS.length >= 1);
  assert.ok(ALL_RELEASE_FILENAMES.includes(CHECKSUMS_FILENAME));

  for (const filename of ALL_RELEASE_FILENAMES) {
    assert.ok(workflow.includes(filename), `release.yml missing ${filename}`);
    assert.ok(doc.includes(filename), `docs/release.md missing ${filename}`);
  }
});
