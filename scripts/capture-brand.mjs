#!/usr/bin/env node
/**
 * Renders Chronicle's brand cards from scripts/templates/brand.html using
 * Playwright/Chromium and the real production-build screenshot in
 * docs/screenshots/:
 *
 *   docs/assets/hero.png               1600×720  (README hero)
 *   public/icons/social-preview.png    1600×900  (GitHub social preview)
 *
 * Usage:
 *   npm ci
 *   npx playwright install --with-deps chromium   # once on a fresh machine
 *   npm run build && npm run capture:screenshots  # refreshes docs/screenshots/*.jpg
 *   npm run capture:brand                         # renders the two PNG cards
 *
 * Prerequisite: docs/screenshots/student-player.jpg and
 * public/icons/icon.svg must exist. No network access is used.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE = path.join(ROOT, 'scripts', 'templates', 'brand.html');
const SHOT = path.join(ROOT, 'docs', 'screenshots', 'student-player.jpg');
const ICON = path.join(ROOT, 'public', 'icons', 'icon.svg');

const TARGETS = [
  { id: 'hero', width: 1600, height: 720, out: path.join(ROOT, 'docs', 'assets', 'hero.png') },
  { id: 'social', width: 1600, height: 900, out: path.join(ROOT, 'public', 'icons', 'social-preview.png') },
];

for (const required of [TEMPLATE, SHOT, ICON]) {
  if (!fs.existsSync(required)) {
    console.error(
      `Missing ${path.relative(ROOT, required)}. Run \`npm run capture:screenshots\` first (after \`npm run build\`).`,
    );
    process.exit(1);
  }
}

for (const target of TARGETS) fs.mkdirSync(path.dirname(target.out), { recursive: true });

let browser;
try {
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto(pathToFileURL(TEMPLATE).href, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map((img) =>
        img.decode ? img.decode().catch(() => undefined) : Promise.resolve(),
      ),
    );
  });

  for (const target of TARGETS) {
    const el = page.locator(`#${target.id}`);
    await el.scrollIntoViewIfNeeded();
    const box = await el.boundingBox();
    if (!box || Math.round(box.width) !== target.width || Math.round(box.height) !== target.height) {
      throw new Error(
        `#${target.id} rendered at ${box ? `${box.width}×${box.height}` : 'nothing'}; expected ${target.width}×${target.height}`,
      );
    }
    await el.screenshot({ path: target.out, type: 'png' });
    console.log(`captured ${path.relative(ROOT, target.out)} (${target.width}x${target.height})`);
  }
} catch (err) {
  console.error('Brand card capture failed:', err);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
