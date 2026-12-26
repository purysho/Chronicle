import type {
  Check,
  ContrastTaskConfig,
  Id,
  StudentContrastCell,
} from '../core/types.ts';

/**
 * Contrast engine (§8.4):
 * Validates declared dimension consistency, evidence links, and explicit significance criteria.
 * Never assigns a universal significance ranking — multiple defensible judgements preserved.
 */
export function evaluateContrastTask(
  cells: StudentContrastCell[],
  selectedCriterionId: Id,
  significanceNote: string,
  task: ContrastTaskConfig
): Check[] {
  const checks: Check[] = [];

  const filledCells = cells.filter((c) => c.text.trim().length > 0);
  const expectedCount = task.caseIds.length * task.dimensions.length;
  const linkedCells = filledCells.filter((c) => c.fragmentIds.length > 0);

  if (filledCells.length === 0) {
    return [
      {
        status: 'insufficient',
        reasonCode: 'CONTRAST_EMPTY_MATRIX',
        message: 'Fill at least one cell in the comparison matrix and attach a supporting source fragment.',
        refs: [],
        scope: task.scopeNote,
      },
    ];
  }

  if (filledCells.length < expectedCount) {
    checks.push({
      status: 'structural-only',
      reasonCode: 'CONTRAST_PARTIAL_MATRIX',
      message: `${filledCells.length} of ${expectedCount} comparison cells completed. Compare the same dimensions across every case.`,
      refs: [],
      scope: task.scopeNote,
    });
  } else {
    checks.push({
      status: 'structural-only',
      reasonCode: 'CONTRAST_MATRIX_COMPLETE',
      message: `All ${expectedCount} comparison cells completed across the declared dimensions.`,
      refs: [],
      scope: task.scopeNote,
    });
  }

  if (linkedCells.length === 0) {
    checks.push({
      status: 'ambiguous',
      reasonCode: 'CONTRAST_NO_EVIDENCE_LINKS',
      message: 'No source fragments linked to comparison cells yet. Link at least one fragment so your comparison can be checked against evidence.',
      refs: [],
      scope: task.scopeNote,
    });
  } else {
    checks.push({
      status: 'supported',
      reasonCode: 'CONTRAST_EVIDENCE_LINKED',
      message: `${linkedCells.length} comparison cell(s) carry linked source fragments.`,
      refs: [],
      scope: task.scopeNote,
    });
  }

  if (!selectedCriterionId || significanceNote.trim().length < 15) {
    checks.push({
      status: 'insufficient',
      reasonCode: 'CONTRAST_MISSING_SIGNIFICANCE_CRITERION',
      message: 'Select a declared significance criterion and briefly justify your judgement. Different criteria can support different defensible conclusions.',
      refs: [],
      scope: task.scopeNote,
    });
  } else {
    checks.push({
      status: 'teacher-review',
      reasonCode: 'CONTRAST_SIGNIFICANCE_TEACHER_REVIEW',
      message: 'Significance criterion declared and saved for human teacher review. Chronicle never imposes a single universal significance rank.',
      refs: [],
      scope: task.scopeNote,
    });
  }

  return checks;
}
