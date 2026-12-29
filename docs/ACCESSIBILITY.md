# Accessibility audit checklist

Chronicle is designed for classroom projectors, keyboard-only navigation and screen readers. This page records what is built in, what has been checked by hand, and what is still pending.

## Built-in provisions

- **Keyboard alternatives everywhere.** No activity requires drag-and-drop. Chronology ordering provides explicit **Move Earlier / Move Later** buttons; the comparison matrix, relation builder and argument builder are plain form controls.
- **Skip link and landmarks.** Every page starts with a skip link to `#main-content`, the primary navigation is labelled (`Primary navigation`), and each view uses one `h1` with ordered headings and semantic `<table>`/`<section>` structure.
- **Visible focus and large targets.** Buttons and form controls keep a visible focus outline; touch targets are at least 40 px tall on projector and tablet layouts.
- **Status is never colour-only.** Every badge pairs an icon and text: `✓ Supported`, `! Conflict`, `~ Ambiguous / overlap`, `○ Insufficient`, `□ Structure check`, `✎ Teacher review`, `× Invalid input`, plus review-state badges such as `Technical preview (draft)`.
- **Contrast and palette.** Archival ink `#173047` on warm paper `#FAF8F3` (≈12.4:1) for body text; teal `#14675F` and warning `#843E36` meet AA for text and controls. Brass `#D6A34A` is used only for decorative accents/indicators, never for small body text.
- **Offline and low-bandwidth safe.** System fonts only (no remote font loading), no animation that cannot be reduced, no timed interactions.
- **Accessible timeline.** The Chronicle module pairs every visual range bar with explicit text dates and an `extentMeaning` label (`occurrence`, `duration`, `uncertainty`) and a text legend.
- **Readable print.** Printable worksheets and the review pack use print stylesheets with break-safe rows.

## Manual test script (run before each release)

| # | Check | Where | Pass? |
|---|---|---|---|
| 1 | Tab from page load reaches the skip link first, then the header brand, then each nav tab in order | Every view | ☐ |
| 2 | Activate **Skip to main content** with Enter — focus moves to the main region | Every view | ☐ |
| 3 | Complete a chronology ordering activity using only the keyboard (Move Earlier / Move Later) and run **Check chronology order** | Student Player | ☐ |
| 4 | The scoped check feedback is announced (visible status region with text, not colour alone) | Student Player | ☐ |
| 5 | Zoom the browser to 200% at 1280×800 — no horizontal scrolling of main content; controls remain reachable | Teacher Studio, Student Player | ☐ |
| 6 | Projector simulation: body text and badges remain legible with reduced contrast/brightness | Classroom Mode | ☐ |
| 7 | Screen reader (NVDA or VoiceOver) reads the Lens Evidence Desk landmark, the source list and each button name | Student Player | ☐ |
| 8 | Every form error explains how to fix the input (e.g. year zero in Author: "Validation failed") | Author | ☐ |
| 9 | Focus order inside dialogs/confirm controls stays logical; Cancel is reachable without a pointer | Help (Clear all local data) | ☐ |
| 10 | `prefers-reduced-motion` — no essential information depends on animation | Every view | ☐ |

## Known limits (honest status)

- A formal **WCAG 2.2 AA audit with real screen readers (NVDA, VoiceOver) has not yet been completed** for `v0.1.4`. The checklist above is the script for that audit; results will be recorded here when done.
- Automated contrast checks cover the palette tokens, not every dynamic badge combination.
- The accessible timeline uses positioned bars inside a labelled track; screen reader users get the same information from the adjacent text dates, not from the bars.
- The review pack (`docs/review/preview-review-pack.html`) is a print document for adults and has not been screen-reader audited.

Found a barrier? Open an issue with the **Bug report** template and include the view, browser and assistive technology used. Never include student personal data.
