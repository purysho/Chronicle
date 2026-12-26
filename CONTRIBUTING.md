# Contributing to Chronicle

Thank you for contributing to **Chronicle**, a free, local-first historical reasoning environment.

## Principles
1. **Deterministic & honest:** Never claim certainty beyond a pack's declared evidence. Unencoded plausible historical claims belong in `teacher-review`.
2. **Zero external dependencies at runtime:** No remote fonts, CDNs, telemetry, ads, or paid APIs.
3. **Human judgement stays central:** No automated essay grading or permanent student labels.
4. **Data-only packs:** All historical content, objectives, and diagnostic rules live inside validated pack data.

## Checks before opening a PR
```sh
npm ci
npm run typecheck
npm test
npm run validate:content
npm run build
npm run test:e2e
```
