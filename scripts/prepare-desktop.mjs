#!/usr/bin/env node
/**
 * Copies the self-contained standalone build into desktop/app/Chronicle.html
 * for the Electron desktop wrapper (electron-builder packages it as an extra
 * resource). Fails closed when the source is missing, is not self-contained,
 * or has no Content-Security-Policy meta tag.
 *
 * Usage: node scripts/prepare-desktop.mjs [source.html] [dest.html]
 *   defaults: release-artifacts/Chronicle.html -> desktop/app/Chronicle.html
 */
import fs from 'node:fs';
import path from 'node:path';

const CWD = process.cwd();
const [srcArg, destArg] = process.argv.slice(2);
const src = path.resolve(CWD, srcArg || path.join('release-artifacts', 'Chronicle.html'));
const dest = path.resolve(CWD, destArg || path.join('desktop', 'app', 'Chronicle.html'));

if (!fs.existsSync(src)) {
  console.error(`Cannot prepare desktop app: missing ${src}`);
  console.error('Build it first with: npm run build && npm run build:standalone');
  process.exit(1);
}

const html = fs.readFileSync(src, 'utf8');
const problems = [];
if (!/<title>[^<]+<\/title>/i.test(html)) problems.push('has no <title>');
if (/<script\b[^>]*\bsrc\s*=/i.test(html)) problems.push('references an external script (<script src>)');
if (/<link\b[^>]*\brel\s*=\s*["']?stylesheet/i.test(html)) problems.push('references an external stylesheet');
if (/<link\b[^>]*\brel\s*=\s*["']?manifest/i.test(html)) problems.push('references a web manifest');
if (!/<meta\b[^>]*http-equiv\s*=\s*["']Content-Security-Policy["']/i.test(html)) {
  problems.push('has no Content-Security-Policy meta tag');
}
if (problems.length > 0) {
  console.error(`Refusing to prepare the desktop app from ${src}:`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.copyFileSync(src, dest);
const relative = (file) => (file.startsWith(CWD + path.sep) ? path.relative(CWD, file) : file);
console.log(
  `prepared ${relative(dest)} (${(Buffer.byteLength(html) / 1024).toFixed(1)} kB) from ${relative(src)}`,
);
