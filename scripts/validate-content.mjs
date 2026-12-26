#!/usr/bin/env node
/**
 * Validates every official technical-preview pack with the same compiler/validator
 * the app uses (src/content/compiler.ts), loaded through Vite's SSR module loader.
 * Exits non-zero if any pack fails validation or exceeds size limits.
 */
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});

let exitCode = 0;
try {
  const { OFFICIAL_PREVIEW_PACKS } = await server.ssrLoadModule('/src/content/registry.ts');
  const { validatePack } = await server.ssrLoadModule('/src/content/compiler.ts');
  const { CHRONICLE_LIMITS } = await server.ssrLoadModule('/src/core/limits.ts');

  for (const pack of OFFICIAL_PREVIEW_PACKS) {
    const result = validatePack(pack);
    const bytes = Buffer.byteLength(JSON.stringify(pack), 'utf8');
    console.log(
      `Chronicle pack "${pack.id}" (${pack.events.length} events, ${pack.sources.length} sources, ${pack.diagnosticRules.length} rules, ${bytes} bytes / ${CHRONICLE_LIMITS.maxPackBytes} limit)`
    );
    console.log(`  reviewState: ${pack.reviewState}`);
    if (result.ok) {
      console.log('  structure: VALID');
    } else {
      console.error('  structure: INVALID');
      for (const issue of result.issues) {
        console.error(`    [${issue.severity}] ${issue.path}: ${issue.message}`);
      }
      exitCode = 1;
    }
  }
} catch (err) {
  console.error(err);
  exitCode = 1;
} finally {
  await server.close();
}

process.exit(exitCode);
