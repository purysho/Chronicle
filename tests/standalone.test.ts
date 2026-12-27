import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const script = path.join(root, 'scripts', 'build-standalone.mjs');

function fixture(indexHtml: string, withAssets = true) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chronicle-standalone-'));
  const dist = path.join(dir, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  if (withAssets) {
    fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
    fs.mkdirSync(path.join(dist, 'icons'), { recursive: true });
    fs.writeFileSync(path.join(dist, 'icons', 'icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"></svg>');
    fs.writeFileSync(
      path.join(dist, 'assets', 'app-abc123.js'),
      'const payload = "</script><script>alert(1)</script><!-- note -->";\nconsole.log(payload);\n',
    );
    fs.writeFileSync(path.join(dist, 'assets', 'app-abc123.css'), 'body { color: #173047; }\n.paper::after { content: "</style>"; }\n');
  }
  fs.writeFileSync(path.join(dist, 'index.html'), indexHtml);
  return { dir, out: path.join(dir, 'out', 'Chronicle.html') };
}

const FULL_INDEX = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; connect-src 'self';" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="icon" type="image/svg+xml" href="./icons/icon.svg" />
    <link rel="icon" type="image/png" sizes="192x192" href="./icons/icon-192.png" />
    <meta property="og:image" content="./icons/social-preview.png" />
    <script type="module" crossorigin src="./assets/app-abc123.js"></script>
    <link rel="stylesheet" crossorigin href="./assets/app-abc123.css">
    <title>Chronicle</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
`;

test('standalone: inlines styles and scripts and removes sibling-file references', () => {
  const fx = fixture(FULL_INDEX);
  try {
    const res = spawnSync(process.execPath, [script, 'dist', fx.out], { cwd: fx.dir, encoding: 'utf8' });
    assert.equal(res.status, 0, res.stderr || res.stdout);
    const html = fs.readFileSync(fx.out, 'utf8');

    assert.ok(html.includes('<style>') && html.includes('color: #173047'), 'CSS should be inlined');
    assert.ok(html.includes('<script type="module">') && html.includes('console.log(payload)'), 'JS should be inlined');
    assert.ok(!/<script\b[^>]*\bsrc=/i.test(html), 'no external script tags may remain');
    assert.ok(!/rel="stylesheet"/i.test(html), 'no stylesheet links may remain');
    assert.ok(!html.includes('./assets/'), 'no ./assets/ references may remain');
    assert.ok(!html.includes('./icons/'), 'no ./icons/ references may remain');
    assert.ok(!/rel="manifest"/i.test(html), 'manifest link must be removed');
    assert.ok(!html.includes('og:image'), 'hosted social meta tags must be removed');

    // Escaped so the inline payload cannot close the script tag or open an HTML comment.
    assert.ok(!html.includes('</script><script>alert(1)'), 'inline JS must escape </script');
    assert.ok(html.includes('<\\/script><script>alert(1)<\\/script>'), 'inline JS should escape closing script tags');
    assert.ok(!html.includes('<!-- note -->'), 'inline JS must escape <!--');
    assert.ok(!html.includes('content: "</style>"'), 'inline CSS must escape </style');

    // Embedded icon as a data URI, no network in the standalone CSP.
    assert.ok(html.includes('data:image/svg+xml;base64,'), 'icon should be embedded as a data URI');
    assert.ok(html.includes("script-src 'unsafe-inline'"), 'standalone CSP should allow inline scripts');
    assert.ok(html.includes("connect-src 'none'"), 'standalone CSP should forbid network connections');
    assert.ok(!html.includes("connect-src 'self'"), 'hosted CSP should be replaced');
    assert.ok(html.includes('single-file offline build'), 'banner comment should identify the standalone build');
  } finally {
    fs.rmSync(fx.dir, { recursive: true, force: true });
  }
});

test('standalone: fails closed when dist/index.html has nothing to inline', () => {
  const fx = fixture('<!doctype html><html><head><title>Empty</title></head><body></body></html>', false);
  try {
    const res = spawnSync(process.execPath, [script, 'dist', fx.out], { cwd: fx.dir, encoding: 'utf8' });
    assert.notEqual(res.status, 0, 'build should fail when no script or stylesheet is found');
    assert.match(res.stderr, /Standalone build failed/);
    assert.ok(!fs.existsSync(fx.out), 'no output file should be written on failure');
  } finally {
    fs.rmSync(fx.dir, { recursive: true, force: true });
  }
});
