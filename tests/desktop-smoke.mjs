#!/usr/bin/env node
/**
 * Electron desktop smoke test.
 *
 * Launches desktop/main.cjs against the prepared standalone build
 * (desktop/app/Chronicle.html), asserts the renderer is sandboxed with no Node
 * globals and makes no network requests, freezes an enquiry, opens Student
 * Player and checks the desktop installer links in Help.
 *
 * Needs a display: on headless Linux run under `xvfb-run -a npm run test:desktop`.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import electronPath from 'electron';
import { _electron as electron } from '@playwright/test';

const root = process.cwd();
const mainFile = path.join(root, 'desktop', 'main.cjs');
const appFile = path.join(root, 'desktop', 'app', 'Chronicle.html');

if (!fs.existsSync(appFile)) {
  console.error(`Missing ${appFile}. Run: npm run build && npm run build:standalone && npm run desktop:prepare`);
  process.exit(1);
}

// CI runners and containers cannot use the Chromium setuid sandbox; this flag
// only affects this smoke test, never the packaged app or its shipped defaults.
const args = [mainFile];
if (process.platform === 'linux' && process.env.CI) args.push('--no-sandbox');

const errors = [];
const externalRequests = [];
const electronApp = await electron.launch({ executablePath: electronPath, args, cwd: root });

try {
  const page = await electronApp.firstWindow();
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('request', (request) => {
    const url = request.url();
    if (!/^(file|data|blob|devtools):/.test(url)) externalRequests.push(url);
  });

  // Reload so every load-time request is observed by the listeners above.
  await page.reload({ waitUntil: 'load' });
  await page.getByRole('heading', { name: 'Teacher Studio', exact: true }).waitFor({ timeout: 10000 });

  const env = await page.evaluate(() => ({
    href: window.location.href,
    require: typeof window.require,
    process: typeof window.process,
    module: typeof window.module,
    buffer: typeof window.Buffer,
    bridge: typeof window.electronAPI,
  }));
  assert.ok(env.href.startsWith('file:') && env.href.endsWith('/Chronicle.html'), `unexpected location ${env.href}`);
  for (const key of ['require', 'process', 'module', 'buffer', 'bridge']) {
    assert.equal(env[key], 'undefined', `window.${key} must not be exposed to the renderer`);
  }

  // Core flow works in the desktop shell.
  await page.getByRole('button', { name: 'Freeze & validate revision' }).click();
  await page.getByText(/Frozen assignment validated/i).waitFor({ timeout: 5000 });
  await page.getByRole('button', { name: 'Open Student Player' }).click();
  await page.getByRole('heading', { name: 'Lens Evidence Desk', exact: true }).waitFor({ timeout: 5000 });

  // Help exposes the one-click installs, including the desktop installers.
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await page.getByRole('heading', { name: /One-click install & offline use/i }).waitFor({ timeout: 5000 });
  for (const filename of [
    'Chronicle-Setup.exe',
    'Chronicle-mac-arm64.dmg',
    'Chronicle-mac-x64.dmg',
    'Chronicle-linux-x64.AppImage',
    'Chronicle-linux-x64.deb',
  ]) {
    const link = page.locator(`a[href$="/releases/latest/download/${filename}"]`).first();
    assert.equal(await link.isVisible(), true, `Help install panel is missing a link for ${filename}`);
  }

  await page.waitForTimeout(300);
  assert.deepEqual(errors, [], `renderer errors: ${errors.join('; ')}`);
  assert.deepEqual(externalRequests, [], `unexpected network requests: ${externalRequests.join(', ')}`);

  console.log(
    JSON.stringify(
      {
        desktop: 'ok',
        window: 'Chronicle (Electron)',
        location: env.href,
        nodeGlobalsExposed: false,
        flows: ['freeze', 'student-player', 'help-install-panel'],
        errors,
        externalRequests,
      },
      null,
      1,
    ),
  );
} finally {
  await electronApp.close();
}
