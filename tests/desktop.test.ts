import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DESKTOP_ARTIFACTS } from '../src/config/release.ts';

const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

test('desktop: Electron entry keeps the renderer sandboxed and offline', () => {
  const main = read('desktop/main.cjs');

  // Renderer isolation: no Node, no preload, sandboxed, same-origin web security.
  assert.match(main, /contextIsolation:\s*true/);
  assert.match(main, /nodeIntegration:\s*false/);
  assert.match(main, /sandbox:\s*true/);
  assert.match(main, /webSecurity:\s*true/);
  assert.doesNotMatch(main, /nodeIntegration:\s*true/);
  assert.doesNotMatch(main, /\bpreload\s*:/);

  // Only the bundled standalone file is loaded; the app never loads a URL.
  assert.match(main, /loadFile\(appFile\)/);
  assert.doesNotMatch(main, /loadURL\(/);

  // New windows and navigation are denied; https links go to the system browser.
  assert.match(main, /setWindowOpenHandler/);
  assert.match(main, /will-navigate/);
  assert.match(main, /url\.protocol === 'https:'/);
  assert.match(main, /setPermissionRequestHandler/);

  // Packaged builds read the file copied in by scripts/prepare-desktop.mjs.
  assert.match(main, /path\.join\(process\.resourcesPath, 'Chronicle\.html'\)/);
});

test('desktop: electron-builder config pins installers for Windows, macOS and Linux', () => {
  const cfg = read('electron-builder.yml');

  assert.ok(cfg.includes('artifactName: Chronicle-Setup.exe'));
  assert.ok(cfg.includes('artifactName: Chronicle-mac-${arch}.dmg'));
  assert.ok(cfg.includes('artifactName: Chronicle-linux-x64.${ext}'));

  assert.match(cfg, /target: nsis/);
  assert.match(cfg, /target: dmg/);
  assert.match(cfg, /target: AppImage/);
  assert.match(cfg, /target: deb/);

  // One-click per-user Windows install; no signing identity for macOS.
  assert.match(cfg, /oneClick:\s*true/);
  assert.match(cfg, /perMachine:\s*false/);
  assert.match(cfg, /identity:\s*null/);

  // The app is the standalone HTML copied in by the prepare script.
  assert.ok(cfg.includes('from: desktop/app/Chronicle.html'));
  assert.ok(cfg.includes('to: Chronicle.html'));
  assert.ok(cfg.includes('desktop/main.cjs'));
  assert.ok(cfg.includes('build/icon.png'));

  // Expanding the artifactName templates yields exactly the pinned contract filenames.
  const expanded = [
    'Chronicle-Setup.exe',
    ...['arm64', 'x64'].map((arch) => `Chronicle-mac-${arch}.dmg`),
    ...['AppImage', 'deb'].map((ext) => `Chronicle-linux-x64.${ext}`),
  ].sort();
  assert.deepEqual(
    DESKTOP_ARTIFACTS.map((a) => a.filename).sort(),
    expanded,
  );
});

test('desktop: release workflow builds on Windows, macOS and Linux and publishes after all jobs', () => {
  const workflow = read('.github/workflows/release.yml');

  // macOS builds on the Intel runner: the arm64 macos-latest pool is capacity-constrained.
  for (const runner of ['windows-latest', 'macos-15-intel', 'ubuntu-latest']) {
    assert.ok(workflow.includes(runner), `release.yml missing runner ${runner}`);
  }
  assert.doesNotMatch(workflow, /os:\s*macos-latest/, 'release.yml should not depend on the arm64 macos-latest pool');
  for (const filename of DESKTOP_ARTIFACTS.map((a) => a.filename)) {
    assert.ok(workflow.includes(filename), `release.yml missing upload path for ${filename}`);
  }
  assert.ok(workflow.includes('scripts/prepare-desktop.mjs'));
  assert.ok(workflow.includes('download-artifact'));
  assert.ok(workflow.includes('--append-sums'));
  assert.match(workflow, /publish:[\s\S]*needs: \[web, desktop\]/);
  assert.match(workflow, /if: startsWith\(github\.ref, 'refs\/tags\/v'\)/);
});

test('desktop: package.json wires the Electron entry, scripts and dev dependencies', () => {
  const pkg = JSON.parse(read('package.json')) as {
    main: string;
    scripts: Record<string, string>;
    devDependencies: Record<string, string>;
  };
  assert.equal(pkg.main, 'desktop/main.cjs');
  assert.equal(pkg.scripts['desktop:prepare'], 'node scripts/prepare-desktop.mjs');
  assert.ok(pkg.scripts['desktop:pack'], 'desktop:pack script missing');
  assert.ok(pkg.scripts['test:desktop'], 'test:desktop script missing');
  assert.ok(pkg.devDependencies.electron, 'electron devDependency missing');
  assert.ok(pkg.devDependencies['electron-builder'], 'electron-builder devDependency missing');
});

test('desktop: prepare script copies only a self-contained standalone build and fails closed', () => {
  const script = path.join(root, 'scripts', 'prepare-desktop.mjs');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'chronicle-desktop-'));
  try {
    const good = '<!doctype html><html><head><title>Chronicle</title><meta http-equiv="Content-Security-Policy" content="default-src \'none\'"></head><body><div id="root"></div></body></html>';
    const goodFile = path.join(tmp, 'good.html');
    fs.writeFileSync(goodFile, good);
    const outFile = path.join(tmp, 'out', 'Chronicle.html');

    const ok = spawnSync(process.execPath, [script, goodFile, outFile], { cwd: root, encoding: 'utf8' });
    assert.equal(ok.status, 0, ok.stderr || ok.stdout);
    assert.equal(fs.readFileSync(outFile, 'utf8'), good);

    // External script / missing CSP must be refused and leave no output behind.
    const badCases: Array<[string, string]> = [
      ['external-script', '<!doctype html><html><head><title>Chronicle</title><meta http-equiv="Content-Security-Policy" content="default-src \'none\'"></head><body><script src="app.js"></script></body></html>'],
      ['no-csp', '<!doctype html><html><head><title>Chronicle</title></head><body><div id="root"></div></body></html>'],
    ];
    for (const [name, html] of badCases) {
      const badFile = path.join(tmp, `${name}.html`);
      const badOut = path.join(tmp, 'bad-out', `${name}.html`);
      fs.writeFileSync(badFile, html);
      const res = spawnSync(process.execPath, [script, badFile, badOut], { cwd: root, encoding: 'utf8' });
      assert.notEqual(res.status, 0, `${name} should be refused`);
      assert.equal(fs.existsSync(badOut), false, `${name} should not be copied`);
    }

    const missing = spawnSync(process.execPath, [script, path.join(tmp, 'nope.html'), path.join(tmp, 'x.html')], {
      cwd: root,
      encoding: 'utf8',
    });
    assert.notEqual(missing.status, 0, 'missing source should fail');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
