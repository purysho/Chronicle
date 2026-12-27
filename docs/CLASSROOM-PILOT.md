# Classroom pilot kit (v0.1.0 technical preview)

This kit is for a teacher who wants to try Chronicle with one class before the preview packs are reviewed. It assumes **no accounts, no student logins and no network dependency** — the app runs from the live PWA, the single-file offline HTML, or a USB stick.

> **Before you start:** both bundled packs (`CH-P001`, `CH-P002`) are technical preview drafts. Use them to evaluate the *workflow*, not as certified curriculum content, and tell learners that the content is a draft. Do not enter real student names — students use an alias in Student Player.

## 1. Before the lesson (15–20 minutes)

1. Open [purysho.github.io/Chronicle](https://purysho.github.io/Chronicle/) once on the teaching device (or open `Chronicle.html`) so the app shell is cached for offline use, then check **Coverage** to see the review state of each pack.
2. Decide the enquiry: for ages 11–14, `CH-P001` (British parliamentary suffrage, 1832–1928); for ages 12–16, `CH-P002` (US constitutional founding, 1777–1791).
3. In **Teacher Studio**, choose the scaffold level: *Guided* for a first attempt, *Partially structured* for mixed classes, *Independent* for extension.
4. Click **Freeze & validate revision**. Note the frozen revision hash and the activity list.
5. Optional: export the **worksheet** for paper backup, or **Export offline HTML** for a class set of devices.
6. On shared devices, open **Help** and enable **Strict Guest Mode (no device writes)** so nothing persists between students.

## 2. Lesson plan (50–60 minutes)

| Phase | Minutes | What happens | Chronicle view |
|---|---|---|---|
| Hook | 5 | Pose the enquiry question from the pack. Learners predict the order of two or three events. | **Classroom Mode** — project the frozen revision; reveal the first prompt only. |
| Chronology | 12 | Learners order events using Move Earlier / Move Later, then run **Check chronology order**. Discuss any `may-overlap` result: overlap is not an error. | **Student Player** — Chronicle module |
| Context | 12 | Learners build links between causes and consequences. Anything the pack does not encode comes back as **✎ Teacher review** — collect those for whole-class discussion. | **Student Player** — Atlas module |
| Sources | 12 | Learners select evidence in the Lens Evidence Desk and answer provenance questions. Highlight any source that is a digest or copy of another: it is the same origin family and is not independent corroboration. | **Student Player** — Lens module |
| Argument | 12 | Learners assemble claim → evidence → reasoning → counterpoint. Chronicle checks structure and evidence references only; it does not grade the essay. | **Student Player** — Argument module |
| Close | 5 | Reveal the teacher guide / key hints in Classroom Mode. Learners export their `.chronicle-response.json` to the class folder if the school allows files to leave the device. | **Classroom Mode** |

## 3. Collecting responses

- Each learner can export `.chronicle-response.json` from Student Player. Collect these through your school's approved channel (a shared drive folder is usually simplest).
- In **Teacher Studio → Response review**, import the files. Duplicate response IDs are merged; nothing is uploaded anywhere.
- Add your own rubric review notes per response. These notes stay in the browser's IndexedDB and are included in a full backup exported from **Help**.

If exporting responses is not appropriate, skip this step — the lesson works without it.

## 4. Observation notes (for the pilot report)

| Question | Notes |
|---|---|
| Could learners start without a teacher demo? | |
| Which scoped-check label confused learners (`may-overlap`, `teacher-review`, `structure check`)? | |
| Did the optional probe help, or did learners skip it? | |
| How long did each module take in practice vs. the estimate? | |
| Any factual wording in a pack that needs a historian's check? | |
| Any accessibility barrier (keyboard, projector contrast, screen reader)? | |
| Did the device stay offline as expected? | |

## 5. Feedback questions for learners (short, anonymous)

1. What did "Supported", "Conflict" and "Teacher review" mean in your own words?
2. Which activity helped you think like a historian most? Why?
3. Was anything on screen hard to read or use?
4. What would you change about the enquiry question?

## 6. Feedback questions for teachers

1. Which parts of the workflow saved time, and which added friction?
2. Which content statements need an independent historian's review before you would use them again?
3. Did any diagnostic rule feel like a label rather than a candidate pattern?
4. What would you need to see before using Chronicle as a regular lesson tool?

Please send findings as a GitHub issue using the **Content review** template (no student personal data), or keep them for the owner's review record. Pilot feedback does **not** by itself promote a pack: see [`docs/review/README.md`](review/README.md).
