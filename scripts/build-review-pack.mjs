#!/usr/bin/env node
/**
 * Builds docs/review/preview-review-pack.html — a printable, self-contained
 * review pack generated from the real content in src/content/ (packs loaded
 * through Vite's SSR module loader so there is no second copy to drift).
 *
 *   npm run review:pack
 *
 * The HTML uses local system fonts, inline CSS only, no scripts and no network
 * requests. Output is deterministic: the same content always produces the same
 * bytes (no build timestamp; a content fingerprint is embedded instead).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs', 'review', 'preview-review-pack.html');

async function main() {
  const server = await createServer({
    root: ROOT,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true },
  });
  try {
    const registry = await server.ssrLoadModule('/src/content/registry.ts');
    const reviewPack = await server.ssrLoadModule('/src/content/reviewPack.ts');
    const release = await server.ssrLoadModule('/src/config/release.ts');

    const packs = registry.OFFICIAL_PREVIEW_PACKS;
    const html = reviewPack.renderReviewPackHtml({ packs, appVersion: release.APP_VERSION });
    const fingerprint = reviewPack.reviewPackFingerprint(packs, release.APP_VERSION);

    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, html, 'utf8');
    const pending = packs.filter((p) => p.reviewState !== 'reviewed').length;
    console.log(
      `wrote ${path.relative(ROOT, OUT)} (${packs.length} packs, ${html.length} chars, fingerprint ${fingerprint})`,
    );
    console.log(`review pending — ${pending} of ${packs.length} pack(s) not yet reviewed`);
  } finally {
    await server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
