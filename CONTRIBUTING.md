# Contributing to Chronicle

Thank you for contributing to **Chronicle**, a free, local-first historical reasoning environment.

## Principles

1. **Deterministic and honest.** Never claim certainty beyond a pack's declared evidence. Unencoded plausible historical claims belong in `teacher-review`, not in a conflict result.
2. **Zero external dependencies at runtime.** No remote fonts, CDNs, telemetry, ads or paid APIs. The app must work from `file://` (standalone HTML) and offline after first load.
3. **Human judgement stays central.** No automated essay grading and no permanent student labels. Diagnostic rules produce *candidate* patterns only, paired with optional, skippable probes.
4. **Data-only packs.** Historical content, objectives, claims and diagnostic rules live inside validated pack data (`src/content/packs/`), never hard-coded in UI components.
5. **Honest labels.** Preview content stays labelled `technical-preview` until independent review is recorded. Do not relabel drafts as reviewed or classroom-certified.

## Checks before opening a PR

```sh
npm ci
npm run typecheck
npm run validate:content
npm run check:release
npm test
npm run build
npm run test:e2e      # needs: npx playwright install --with-deps chromium
npm run build:standalone
npm run desktop:prepare
npm run test:desktop  # Electron smoke test; on headless Linux: xvfb-run -a npm run test:desktop
```

If you change anything in `desktop/`, `electron-builder.yml` or the installer filenames, also run `npm run desktop:pack` on your own OS and update the README, `src/config/release.ts`, `release.mjs` and the tests together — `npm run check:release` fails on drift.

If you change preview pack content, also run `npm run review:pack` and commit the regenerated `docs/review/preview-review-pack.html` — `npm test` fails while it is stale. If you change UI or copy, refresh the screenshots with `npm run capture:screenshots` and `npm run capture:brand` and commit the updated images.

## Adding or editing a content pack

1. Follow the schema in `src/core/types.ts` and the structure of existing packs in `src/content/packs/`.
2. Use only original author summaries (`representation: "author-summary"`) unless you have cleared the rights; record the archival catalogue ID, rights status and origin family for every source.
3. Never present a digest, copy or translation as independent corroboration — give it the same `originFamilyId` and set `derivedFromSourceId`.
4. Keep `reviewState: 'technical-preview'` for bundled preview packs and add manifest `reviews` entries as pending/approved-preview only.
5. Run `npm run validate:content`, `npm test` and `npm run review:pack`.

## Pull request expectations

- Keep changes focused; explain what changed and how you checked it.
- Never include real student data, personal signatures, reviewer contact details or secrets in commits, issues or test fixtures.
- UI changes should keep keyboard access (no drag-only interactions) and text labels alongside colour.
- Do not add a runtime dependency without a strong reason; everything that can be a build-time or pure-TS utility should stay that way.

By contributing you agree that code contributions are licensed under the [MIT Licence](LICENSE) and original educational content contributions under the proposed [CC BY 4.0 content licence](docs/CONTENT-LICENCE.md).
