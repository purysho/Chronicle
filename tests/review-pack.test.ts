import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { OFFICIAL_PREVIEW_PACKS } from '../src/content/registry.ts';
import { renderReviewPackHtml, reviewPackFingerprint } from '../src/content/reviewPack.ts';
import { APP_VERSION } from '../src/config/release.ts';

const root = process.cwd();
const committedFile = path.join(root, 'docs', 'review', 'preview-review-pack.html');

test('review pack: committed HTML matches current preview content', () => {
  assert.ok(fs.existsSync(committedFile), 'docs/review/preview-review-pack.html is missing — run `npm run review:pack`');
  const expected = renderReviewPackHtml({ packs: OFFICIAL_PREVIEW_PACKS, appVersion: APP_VERSION });
  const committed = fs.readFileSync(committedFile, 'utf8');
  assert.equal(committed, expected, 'docs/review/preview-review-pack.html is stale — run `npm run review:pack`');
});

test('review pack: deterministic, fingerprinted, and free of scripts or external resources', () => {
  const a = renderReviewPackHtml({ packs: OFFICIAL_PREVIEW_PACKS, appVersion: APP_VERSION });
  const b = renderReviewPackHtml({ packs: OFFICIAL_PREVIEW_PACKS, appVersion: APP_VERSION });
  assert.equal(a, b, 'renderReviewPackHtml must be deterministic');

  const fingerprint = reviewPackFingerprint(OFFICIAL_PREVIEW_PACKS, APP_VERSION);
  assert.match(fingerprint, /^[0-9a-f]{16}$/);
  assert.ok(a.includes(`data-fingerprint="${fingerprint}"`));
  assert.ok(!/<script/i.test(a), 'review pack must not contain scripts');
  assert.ok(!/(?:src|href)="https?:/i.test(a), 'review pack must not reference external resources');
  assert.ok(!/@import|url\(\s*['"]?https?:/i.test(a), 'review pack CSS must not fetch external resources');

  for (const pack of OFFICIAL_PREVIEW_PACKS) {
    assert.ok(a.includes(pack.id), `review pack missing pack ${pack.id}`);
    for (const rule of pack.diagnosticRules) {
      assert.ok(a.includes(rule.code), `review pack missing rule ${rule.code}`);
    }
  }
  assert.ok(a.includes('not evidence of review'), 'review pack must state that it is not evidence of review');
});
