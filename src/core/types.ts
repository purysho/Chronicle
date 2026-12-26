export type Id = string;
export type Revision = string;

export type Era = 'BCE' | 'CE';

/** Positive integer >= 1; there is no year zero. */
export interface HistoricalYear {
  era: Era;
  year: number;
}

export type ExtentPrecision = 'year' | 'decade' | 'century' | 'range';
export type ExtentMeaning = 'occurrence' | 'duration' | 'uncertainty';

export type TemporalExtent =
  | {
      kind: 'known';
      earliest: HistoricalYear;
      latest: HistoricalYear;
      precision: ExtentPrecision;
      approximate: boolean;
      extentMeaning: ExtentMeaning;
      label?: string;
    }
  | {
      kind: 'unknown';
      note?: string;
    };

export type OrderRelation =
  | 'definitely-before'
  | 'definitely-after'
  | 'may-overlap'
  | 'same-year-point'
  | 'unknown';

export type EvidenceRef = {
  packId: Id;
  packRevision: Revision;
  sourceId: Id;
  fragmentId: Id;
};

export type EpistemicKind =
  | 'documented-fact'
  | 'reported-claim'
  | 'interpretation'
  | 'unknown';

export type CheckStatus =
  | 'supported'
  | 'contradicted'
  | 'ambiguous'
  | 'insufficient'
  | 'structural-only'
  | 'teacher-review'
  | 'unsupported'
  | 'invalid-input';

export interface Check {
  status: CheckStatus;
  reasonCode: string;
  message: string;
  refs: EvidenceRef[];
  scope: string;
  ruleRevision?: Revision;
}

export type EdgeKind =
  | 'precedes'
  | 'contributes-to'
  | 'enables'
  | 'constrains'
  | 'consequence-of'
  | 'co-occurs-with'
  | 'contrasts-with'
  | 'located-at'
  | 'affiliated-with';

export type ReviewState = 'draft' | 'technical-preview' | 'reviewed' | 'revoked';

export type RightsStatus =
  | 'cleared-original'
  | 'cleared-open-licence'
  | 'public-domain-verified'
  | 'teacher-private'
  | 'unresolved-for-reproduction';

export type RepresentationKind =
  | 'author-summary'
  | 'paraphrase'
  | 'transcript'
  | 'excerpt'
  | 'translation'
  | 'contextual-note';

export type RelativeStatus = 'primary' | 'secondary' | 'contextual';

export type OriginRelation =
  | 'same-source'
  | 'shared-origin-family'
  | 'derivative-pair'
  | 'distinct-documented-origin'
  | 'unknown-dependence';

export type Result<T, E> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export interface HistoricalEvent {
  id: Id;
  label: string;
  summary: string;
  extent: TemporalExtent;
  entityIds: Id[];
  placeIds: Id[];
  claimIds: Id[];
  evidenceRefs: EvidenceRef[];
  uncertaintyNote?: string;
  tags: string[];
}

export interface HistoricalEntity {
  id: Id;
  kind: 'person' | 'group' | 'institution' | 'legislation' | 'movement' | 'concept';
  displayName: string;
  aliases: { label: string; periodNote: string }[];
  context: string;
  evidenceRefs: EvidenceRef[];
}

export interface HistoricalPlace {
  id: Id;
  name: string;
  periodNote: string;
  modernLocator?: string;
  context: string;
  uncertaintyNote?: string;
}

export interface SourceFragment {
  id: Id;
  sourceId: Id;
  representation: RepresentationKind;
  locator: string;
  text: string;
  accessibleEquivalent: string;
  attribution: string;
  isAdaptation: boolean;
  adaptationNote?: string;
}

export interface SourceRecord {
  id: Id;
  title: string;
  creator: string | 'unknown';
  creationExtent: TemporalExtent;
  subjectExtent: TemporalExtent;
  sourceType: string;
  relativeStatus: RelativeStatus;
  documentedAudience: string | 'unknown';
  documentedPurpose: string | 'unknown';
  collection: string;
  catalogueId: string;
  url?: string;
  retrievalDate?: string;
  originFamilyId: Id;
  derivedFromSourceId?: Id;
  derivationKind?: 'copy' | 'translation' | 'excerpt' | 'summary-of' | 'reproduction';
  rightsStatus: RightsStatus;
  licenceNote: string;
  limitations: string;
  fragments: SourceFragment[];
}

export interface ClaimRecord {
  id: Id;
  proposition: string;
  epistemicKind: EpistemicKind;
  scope: string;
  temporalExtent?: TemporalExtent;
  evidenceRefs: EvidenceRef[];
  limitations: string;
  alternativeInterpretations?: string[];
}

export interface RelationshipRecord {
  id: Id;
  fromId: Id;
  toId: Id;
  kind: EdgeKind;
  scope: string;
  rationale: string;
  evidenceRefs: EvidenceRef[];
  limitations: string;
  entailsPrecedence: boolean;
  acceptedInTasks?: Id[];
  disallowedInTasks?: { taskId: Id; reason: string }[];
}

export interface ObjectiveRecord {
  id: Id;
  skill: 'chronology' | 'continuity-change' | 'causation' | 'context' | 'sourcing' | 'corroboration' | 'comparison' | 'argument';
  stage: string;
  action: string;
  frameworkNote: string;
}

export type ScaffoldLevel = 'guided' | 'partially-structured' | 'independent';

export type ActivityKind =
  | 'chronology-order'
  | 'relation-graph'
  | 'evidence-lens'
  | 'contrast-matrix'
  | 'argument-builder';

export interface PrecedenceConstraint {
  beforeId: Id;
  afterId: Id;
  reason: string;
  refs: EvidenceRef[];
}

export interface OverlapNote {
  itemA: Id;
  itemB: Id;
  relation: 'may-overlap' | 'same-year-point' | 'unknown';
  explanation: string;
}

export interface ChronologyTaskConfig {
  kind: 'chronology-order';
  eventIds: Id[];
  requiredPrecedence: PrecedenceConstraint[];
  overlapNotes: OverlapNote[];
  allowClassificationProbe?: boolean;
}

export interface RelationTaskConfig {
  kind: 'relation-graph';
  nodeIds: Id[];
  allowedKinds: EdgeKind[];
  scope: string;
  acceptedEdges: { fromId: Id; toId: Id; kind: EdgeKind; rationale: string; refs: EvidenceRef[] }[];
  disallowedEdges: { fromId: Id; toId: Id; kind: EdgeKind; reasonCode: string; reason: string; refs: EvidenceRef[] }[];
}

export interface EvidenceLensTaskConfig {
  kind: 'evidence-lens';
  subQuestions: {
    id: Id;
    prompt: string;
    scope: string;
    acceptedFragmentIds: Id[];
    distractorRationales: Record<Id, string>;
    corroborationPair?: {
      sourceA: Id;
      sourceB: Id;
      expectedOriginRelation: OriginRelation;
      note: string;
    };
  }[];
  sourceIds: Id[];
}

export interface ContrastTaskConfig {
  kind: 'contrast-matrix';
  caseIds: Id[];
  dimensions: { id: Id; label: string; description: string }[];
  significanceCriteria: { id: Id; label: string; prompt: string }[];
  scopeNote: string;
  sampleDefensiblePoints: { caseId: Id; dimensionId: Id; note: string; refs: EvidenceRef[] }[];
}

export interface ArgumentTaskConfig {
  kind: 'argument-builder';
  enquiryClaimPrompt: string;
  requiredMinEvidence: number;
  requireReasoning: boolean;
  requireCounterpoint: boolean;
  sentenceFrames: {
    claim: string;
    evidence: string;
    reasoning: string;
    counterpoint: string;
  };
  alternativeInterpretations: string[];
}

export interface ActivityRecord {
  id: Id;
  title: string;
  kind: ActivityKind;
  prompt: string;
  scope: string;
  durationMinutes: number;
  skills: ObjectiveRecord['skill'][];
  scaffoldHints: Record<ScaffoldLevel, string>;
  config:
    | ChronologyTaskConfig
    | RelationTaskConfig
    | EvidenceLensTaskConfig
    | ContrastTaskConfig
    | ArgumentTaskConfig;
  transferActivityId?: Id;
  probeRef?: Id;
  teacherNote: string;
}

export interface DiagnosticRule {
  id: Id;
  code: string; // e.g. CH-R01
  revision: Revision;
  reviewState: ReviewState;
  taskKinds: ActivityKind[];
  observationCodes: string[];
  candidate: string;
  alternatives: string[];
  probe?: {
    id: Id;
    question: string;
    options: { id: Id; label: string; effect: 'supports-pattern' | 'disconfirms' | 'ambiguous' }[];
  };
  scaffoldGuidance: string;
  transferHint: string;
  maxProbes: number;
  maxGuidedAttempts: number;
}

export interface RubricCriterion {
  id: Id;
  label: string;
  description: string;
  levels: { label: 'Emerging' | 'Developing' | 'Secure' | 'Strong'; descriptor: string }[];
}

export interface EnquiryRecord {
  id: Id;
  title: string;
  question: string;
  contextSummary: string;
  ageBand: string;
  durationMinutes: number;
  activityIds: Id[];
  sourceIds: Id[];
  contentNotice?: string;
  teacherGuide: string;
  rubric: RubricCriterion[];
  glossary: { term: string; definition: string }[];
  exampleNote: string;
}

export interface ReviewRecord {
  role: string;
  reviewer: string;
  date: string;
  decision: 'pending' | 'approved-preview' | 'approved' | 'rejected';
  scope: string;
  notes: string;
}

export interface Pack {
  kind: 'chronicle.pack';
  schemaVersion: 1;
  id: Id;
  revision: Revision;
  language: 'en-GB' | 'en-US';
  title: string;
  subtitle: string;
  periodLabel: string;
  ageBand: string;
  scope: string;
  reviewState: ReviewState;
  packHash?: string;
  sourceManifestNote: string;
  objectives: ObjectiveRecord[];
  events: HistoricalEvent[];
  entities: HistoricalEntity[];
  places: HistoricalPlace[];
  sources: SourceRecord[];
  claims: ClaimRecord[];
  relationships: RelationshipRecord[];
  enquiries: EnquiryRecord[];
  activities: ActivityRecord[];
  diagnosticRules: DiagnosticRule[];
  reviews: ReviewRecord[];
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  code: string;
  path: string;
  message: string;
}

export interface AssignmentOptions {
  enquiryId: Id;
  scaffoldLevel: ScaffoldLevel;
  selectedActivityIds: Id[];
  teacherInstructions: string;
  includeProbes: boolean;
  maxProbes: number;
  showMetadataHints: boolean;
}

export interface FrozenAssignment {
  kind: 'chronicle.assignment';
  schemaVersion: 1;
  assignmentId: Id;
  assignmentRevision: Revision;
  assignmentHash: string;
  createdAt: string;
  packId: Id;
  packRevision: Revision;
  packHash: string;
  packReviewState: ReviewState;
  compilerVersion: string;
  options: AssignmentOptions;
  enquiry: EnquiryRecord;
  activities: ActivityRecord[];
  events: HistoricalEvent[];
  entities: HistoricalEntity[];
  places: HistoricalPlace[];
  sources: SourceRecord[];
  claims: ClaimRecord[];
  relationships: RelationshipRecord[];
  diagnosticRules: DiagnosticRule[];
}

/* Student response types */

export interface StudentEdge {
  id: Id;
  fromId: Id;
  toId: Id;
  kind: EdgeKind;
  evidenceRefs: EvidenceRef[];
  note: string;
}

export interface StudentContrastCell {
  caseId: Id;
  dimensionId: Id;
  text: string;
  fragmentIds: Id[];
}

export interface StudentArgumentDraft {
  claim: string;
  evidenceItems: { id: Id; fragmentId: Id; note: string }[];
  reasoning: string;
  counterpoint: string;
  qualification: string;
  selectedCriterion?: string;
}

export type ActivityResponseData =
  | { kind: 'chronology-order'; orderedEventIds: Id[]; overlapNote?: string }
  | { kind: 'relation-graph'; edges: StudentEdge[] }
  | {
      kind: 'evidence-lens';
      selections: Record<Id, Id[]>;
      originJudgements: Record<Id, OriginRelation | ''>;
      notes: Record<Id, string>;
    }
  | {
      kind: 'contrast-matrix';
      cells: StudentContrastCell[];
      selectedCriterionId: Id;
      significanceNote: string;
    }
  | { kind: 'argument-builder'; draft: StudentArgumentDraft };

export interface Observation {
  id: Id;
  activityId: Id;
  attemptNumber: number;
  timestamp: string;
  packRevision: Revision;
  ruleRevision?: Revision;
  reasonCode: string;
  status: CheckStatus;
  scaffoldLevel: ScaffoldLevel;
  supportKind: 'guided' | 'independent' | 'transfer';
  evidenceRefs: EvidenceRef[];
}

export type DiagnosisState =
  | 'unknown'
  | 'candidate'
  | 'supported-pattern'
  | 'contradicted'
  | 'withdrawn';

export interface DiagnosisRecord {
  ruleId: Id;
  ruleCode: string;
  state: DiagnosisState;
  candidateLabel: string;
  alternatives: string[];
  probesUsed: number;
  probeChoiceId?: Id;
  guidedAttempts: number;
  skipped: boolean;
  note: string;
}

export interface ActivityAttemptRecord {
  activityId: Id;
  attemptCount: number;
  response: ActivityResponseData;
  checks: Check[];
  observations: Observation[];
  diagnoses: DiagnosisRecord[];
  updatedAt: string;
}

export interface ResponseBundle {
  kind: 'chronicle.response';
  schemaVersion: 1;
  responseId: Id;
  alias: string;
  assignmentId: Id;
  assignmentHash: string;
  packId: Id;
  packRevision: Revision;
  packHash: string;
  scaffoldLevel: ScaffoldLevel;
  exportedAt: string;
  attempts: Record<Id, ActivityAttemptRecord>;
  bookmarkedFragmentIds: Id[];
  annotations: Record<Id, string>;
  teacherReview?: TeacherReviewEntry;
}

export interface TeacherReviewEntry {
  reviewedAt: string;
  reviewerNote: string;
  criterionLevels: Record<Id, 'Emerging' | 'Developing' | 'Secure' | 'Strong' | 'Not assessed'>;
  activityAnnotations: Record<Id, string>;
}
