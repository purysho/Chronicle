import type {
  ActivityKind,
  Check,
  DiagnosisRecord,
  DiagnosticRule,
  Id,
} from '../core/types.ts';

/**
 * Shared Historical Reasoning Intervention Engine (§7.1–7.5).
 * Follows Axiom's evidence discipline:
 * - An observable error is only a CANDIDATE pattern, never a mental-state diagnosis.
 * - Optional discriminating probes confirm/disconfirm/withdraw.
 * - Respects max probes and max guided attempts; allows skip/exit anytime.
 */
export function diagnoseFromChecks(
  activityKind: ActivityKind,
  checks: Check[],
  rules: DiagnosticRule[],
  existingDiagnoses: DiagnosisRecord[],
  maxProbesOverride?: number
): DiagnosisRecord[] {
  const existingMap = new Map(existingDiagnoses.map((d) => [d.ruleId, d]));
  const result: DiagnosisRecord[] = [...existingDiagnoses];

  for (const check of checks) {
    if (
      check.status === 'supported' ||
      check.status === 'structural-only' ||
      check.status === 'teacher-review'
    ) {
      continue;
    }

    const matchingRule = rules.find(
      (r) =>
        r.taskKinds.includes(activityKind) &&
        r.observationCodes.includes(check.reasonCode)
    );
    if (!matchingRule) continue;

    const already = existingMap.get(matchingRule.id);
    if (already) {
      // Keep prior state unless already withdrawn/contradicted
      continue;
    }

    const maxAllowed =
      maxProbesOverride !== undefined
        ? Math.min(maxProbesOverride, matchingRule.maxProbes)
        : matchingRule.maxProbes;

    const newDiag: DiagnosisRecord = {
      ruleId: matchingRule.id,
      ruleCode: matchingRule.code,
      state: 'candidate',
      candidateLabel: matchingRule.candidate,
      alternatives: [...matchingRule.alternatives],
      probesUsed: 0,
      guidedAttempts: 0,
      skipped: maxAllowed <= 0,
      note: 'Observable response pattern noted as a candidate only — alternative explanations remain open.',
    };
    existingMap.set(matchingRule.id, newDiag);
    result.push(newDiag);
  }

  return result;
}

export function applyProbeResponse(
  diagnosis: DiagnosisRecord,
  rule: DiagnosticRule,
  optionId: Id
): DiagnosisRecord {
  const opt = rule.probe?.options.find((o) => o.id === optionId);
  if (!opt) return diagnosis;

  const probesUsed = diagnosis.probesUsed + 1;
  if (opt.effect === 'supports-pattern') {
    return {
      ...diagnosis,
      probesUsed,
      probeChoiceId: optionId,
      state: 'supported-pattern',
      note: 'Probe response is consistent with this reviewed pattern (still not a diagnosis of thoughts or ability). Try the scaffold or independent transfer item.',
    };
  }
  if (opt.effect === 'disconfirms') {
    return {
      ...diagnosis,
      probesUsed,
      probeChoiceId: optionId,
      state: 'contradicted',
      note: 'Probe response contradicts this candidate pattern, so it has been withdrawn.',
    };
  }
  return {
    ...diagnosis,
    probesUsed,
    probeChoiceId: optionId,
    state: 'unknown',
    note: 'Probe evidence is ambiguous; Chronicle abstains from inferring a pattern.',
  };
}

export function skipDiagnosisProbe(diagnosis: DiagnosisRecord): DiagnosisRecord {
  return {
    ...diagnosis,
    skipped: true,
    state: 'withdrawn',
    note: 'Probe skipped by learner. Candidate withdrawn with no penalty.',
  };
}
