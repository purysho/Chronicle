# Preview content review and sign-off

Chronicle ships two bundled packs as **technical preview content, review pending** (`reviewState: "technical-preview"`): `CH-P001` British parliamentary suffrage and `CH-P002` US constitutional founding, 1777–1791. This folder holds the printable pack that independent reviewers use, and this file explains what approval changes in the repository.

| File | What it is |
| --- | --- |
| [`preview-review-pack.html`](preview-review-pack.html) | Printable, self-contained review pack generated from `src/content/packs/*.ts`. Open it in any browser and print to PDF or paper. |
| `README.md` | This process note. |

## Who reviews what

- **History educator (independent):** are event dates and extents defensible (including BCE/CE handling and overlapping periods)? Are claims labelled correctly as documented fact, reported claim or interpretation? Are the teacher guides, example responses and rubric descriptors historically sound? Do diagnostic rule candidates describe plausible patterns rather than diagnoses?
- **Content rights reviewer (independent):** are archival catalogue IDs and origin families accurate? Are derivative or digest sources kept distinct from independent corroboration? Are rights status, licence notes and representation accurate and sensitive?
- **Classroom reviewer / project owner:** are enquiries, scaffolds, optional probes and durations usable in class? Is the age band right? The owner records the scope decision for any pack or rule that is not approved.

Chronicle's own documentation and tests are not a review. Nothing in the pack or app may say "reviewed" or "classroom-certified" until both independent reviewers have signed the same pack revision.

## Current state (honest snapshot)

- 2 of 2 packs: `technical-preview` (draft), review **pending**.
- Each pack manifest records a single `approved-preview` entry from the product owner, explicitly scoped to "Technical preview fixture only (not classroom-certified)".
- Sources are original author summaries referencing public archival catalogue IDs (e.g. UK Parliamentary Archives `HL/PO/PU/1/1918/7&8G5c64` and `HL/PO/PU/1/1928/18&19G5c12`); derivative/digest records share origin families and are never counted as independent corroboration.
- `npm run validate:content` and the pack compiler reject malformed packs; the app labels every pack and rule with its review state in Teacher Studio, Student Player, Coverage and exports.

## How to record a sign-off in the repo

1. Reviewers complete the sign-off sheet in the pack (Approve / Revise / Keep as preview per pack, and per diagnostic rule) and sign and date it. Keep signed copies in the project owner's private records — do **not** commit personal signatures, contact details or reviewer-private notes to a public repository.
2. Once both reviewers approve a pack revision, update that pack in `src/content/packs/`:
   - add the review records to `reviews` (role, initials, date, decision `approved`, scope, notes);
   - set `reviewState: 'reviewed'` only when every blocker is closed;
   - bump `revision` and update the README, `CHANGELOG.md` and `docs/DECISIONS.md`.
3. Record the public record of the review in [`docs/DECISIONS.md`](../DECISIONS.md) (roles or initials, date, packs approved — not private contact details) and add a `CHANGELOG.md` entry.
4. Run `npm run review:pack` (regenerates the pack from the content), `npm run validate:content`, `npm test` and `npm run typecheck`.
5. Partial approval should be expressed as a separate, explicitly reviewed pack — not by relabelling an unreviewed pack. While the bundled packs remain drafts, the app keeps its review-pending labels.

## Regenerating the pack

```bash
npm run review:pack
```

The pack is deterministic for the same content: a content fingerprint is embedded in the HTML (`data-fingerprint`), and `tests/review-pack.test.ts` fails if the committed pack is out of date with `src/content`. Do not hand-edit the HTML.

## Scope and privacy

The pack is a review document for adults, not student-facing material and not a curriculum resource. Curriculum references (e.g. England KS3 / US Grades 6–10 discovery mappings) are discovery notes, not endorsements by any examination board or standards body. Original educational content is offered under CC BY 4.0 as a proposed baseline — see [`docs/CONTENT-LICENCE.md`](../CONTENT-LICENCE.md).
