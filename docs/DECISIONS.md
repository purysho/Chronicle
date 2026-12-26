# Architecture Decision Records (Summary)

- **ADR-001 — Browser-first local-first runtime:** React 19 + TypeScript + Vite 6 with zero backend, zero accounts, and zero remote fonts/CDNs. Electron desktop packaging is deferred past v0.1.0.
- **ADR-002 — Pure deterministic engines:** Temporal (BCE/CE, no year zero, Kahn DAG), Atlas (anti-inference `teacher-review`), Lens (origin-family corroboration), Contrast, and Argument (structural-only) live in pure TypeScript modules independent of React.
- **ADR-003 — Canonical SHA-256 assignment hashing:** Frozen assignments use sorted-key UTF-8 JSON serialisation with a pure-JS SHA-256 fallback for offline/non-secure origins.
- **ADR-004 — Atomic IndexedDB storage with legacy migration:** Mirrors Axiom's storage pattern — single atomic read-write snapshot in IndexedDB (`chronicle` v1), automatic copy from legacy `localStorage` keys (retained as backup), `localStorage` fallback when IndexedDB is unavailable, and strict `guestNoWrite` mode.
- **ADR-005 — Data-only packs & honest review labels:** `CH-P001` and `CH-P002` remain explicitly labelled `technical-preview` until independent historical educator and rights review completes.
