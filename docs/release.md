# Chronicle Release Contract (Browser-First)

Per `CH-SRS-001` §15.1 and `SHIPPING-PLAYBOOK.md`:

- **Repository:** `purysho/Chronicle` (proposed; no release published yet)
- **Version:** `0.1.0` (technical preview — not yet certified classroom-ready)
- **Workflow policy:** Manual `workflow_dispatch` builds artifacts only; only a `v*` tag matching `package.json` publishes a GitHub Release.
- **Refuse overwrite:** Existing tags/releases are never silently overwritten.

| Artifact | Purpose |
| --- | --- |
| `Chronicle.html` | Hosted/release build snapshot of `dist/index.html` |
| `SHA256SUMS.txt` | Verified SHA-256 checksum for every published artifact |
| `dist/` | Deployed to GitHub Pages via `.github/workflows/pages.yml` (Owner sets Settings → Pages → Source: GitHub Actions) |
