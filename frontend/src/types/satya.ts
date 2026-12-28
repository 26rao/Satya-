export type DecisionType = "RESOLVED" | "REVIEW REQUIRED" | "INCOMPLETE";
export type CategoryType = "deadline" | "financial" | "eligibility" | "documentation" | "submission";
export type RelationshipType =
  | "SUPERSEDES"
  | "UNCHANGED"
  | "CONTRADICTS"
  | "DIFFERENT_FIELD"
  | "UNRESOLVED"
  | "SUPPORTS";

export type ProvenanceType =
  | "synthetic_benchmark_reference"
  | "manual_playground_capture"
  | "official_api_export";

export interface ChangeRecord {
  field_name: string;
  category: CategoryType;
  previous_value: string | null;
  revised_value: string | null;
  original_page: number | null;
  amendment_page: number | null;
  relationship?: RelationshipType;
  supporting_quote?: string | null;
  recommended_action?: string | null;
}

export interface ConflictRecord {
  field_name: string;
  reason: string;
}

export interface CaseManifestEntry {
  case_id: string;
  split: "development" | "test";
  category: string;
  title: string;
  tender_reference: string;
  expected_decision: DecisionType;
  bundle_pdf: string;
  document_files: string[];
  total_pages: number;
  ground_truth_file: string;
}

export interface GroundTruthCase {
  case_id: string;
  split: "development" | "test";
  category: string;
  title: string;
  tender_reference: string;
  expected_decision: DecisionType;
  bundle_pdf: string;
  total_pages: number;
  documents: string[];
  original_requirements: Record<string, string | null>;
  expected_current_requirements: Record<string, string | null>;
  expected_changes: ChangeRecord[];
  expected_conflicts: ConflictRecord[];
  expected_missing: ConflictRecord[];
}

export interface ImportedRunResult {
  case_id: string;
  system?: "satya" | "baseline";
  provenance: ProvenanceType | string;
  credits_used?: number;
  execution_seconds?: number;
  tender_reference?: string | null;
  overall_decision: DecisionType;
  original_requirements?: Record<string, string | null>;
  documents_processed?: string[];
  total_pages?: number;
  current_requirements: Record<string, string | null>;
  confirmed_amendments: ChangeRecord[];
  unresolved_conflicts: ConflictRecord[];
  missing_information: ConflictRecord[];
}

export interface SystemMetrics {
  system_name: string;
  cases_evaluated: number;
  decision_accuracy: number;
  change_precision: number;
  change_recall: number;
  current_req_accuracy: number;
  amendment_resolution_accuracy: number;
  incorrect_accepted_count: number;
  unnecessary_review_count: number;
  conflict_detection_accuracy: number;
  evidence_correctness: number;
  action_checklist_completeness: number;
  total_credits: number;
  avg_execution_seconds: number | null;
  per_case: Array<{
    case_id: string;
    expected_decision: string;
    predicted_decision: string;
    decision_correct: boolean;
    requirements_matched: string;
    provenance: string;
    credits_used: number;
  }>;
}

export interface EvaluationSummary {
  mode: "comparison" | "single";
  baseline?: SystemMetrics | null;
  satya?: SystemMetrics | null;
  system?: SystemMetrics | null;
}

export interface ChecklistItem {
  id: string;
  group:
    | "Financial preparation"
    | "Documentation"
    | "Eligibility reassessment"
    | "Submission scheduling"
    | "Human review";
  field_name: string;
  action: string;
  docStatus: "VERIFIED_CHANGE" | "NEEDS_REVIEW" | "MISSING_EVIDENCE";
}
