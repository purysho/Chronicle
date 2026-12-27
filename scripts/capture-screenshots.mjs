#!/usr/bin/env node
/**
 * Captures real screenshots of the production build (dist/) at 1280×800 as
 * JPEG files in docs/screenshots/. Only reference these in the README after
 * this script has actually run and produced the files.
 *
 * Usage: npm run build && npm run capture:screenshots
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'docs', 'screenshots');
const PORT = Number(process.env.CAPTURE_PORT || 4188);
const BASE = `http://127.0.0.1:${PORT}`;

if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const server = spawn(process.execPath, ['scripts/serve-dist.mjs'], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT) },
  stdio: ['ignore', 'pipe', 'pipe'],
});

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(BASE, { signal: AbortSignal.timeout(1000) });
      if (res.ok) return;
    } catch {
      /* not ready yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`dist server did not start on ${BASE}`);
}

async function shot(page, name) {
  const file = path.join(OUT_DIR, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 84, fullPage: false });
  console.log(`captured ${path.relative(ROOT, file)}`);
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.on('dialog', (d) => void d.dismiss());
  await page.goto(BASE, { waitUntil: 'networkidle' });

  // 1. Teacher Studio default view: catalogue, prepare & freeze panel, exports.
  await page.getByRole('heading', { name: 'Teacher Studio', exact: true }).waitFor();
  await shot(page, 'teacher-studio');

  // 2. Student Player: freeze the default enquiry, open the player, run a scoped check.
  await page.getByRole('button', { name: 'Freeze & validate revision', exact: true }).click();
  await page.getByText(/Frozen assignment validated/i).waitFor();
  await page.getByRole('button', { name: 'Open Student Player', exact: true }).click();
  await page.getByRole('heading', { name: 'Lens Evidence Desk', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Check chronology order', exact: true }).click();
  const feedback = page.getByText('Scoped check feedback', { exact: true });
  await feedback.waitFor();
  await feedback.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await shot(page, 'student-player');

  // 3. Coverage manifest: review status, diagnostic rules, declared limits.
  await page.getByRole('button', { name: 'Coverage', exact: true }).click();
  await page.getByRole('heading', { name: 'Coverage manifest & limitations', exact: true }).waitFor();
  await page.waitForTimeout(300);
  await shot(page, 'coverage');

  // 4. Classroom Mode: projection view of the frozen revision.
  await page.getByRole('button', { name: 'Classroom', exact: true }).click();
  await page.getByText(/Classroom Projector Mode/i).first().waitFor();
  await page.waitForTimeout(300);
  await shot(page, 'classroom-mode');
} catch (err) {
  console.error('Screenshot capture failed:', err);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill();
}
