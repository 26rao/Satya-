import type {
  CaseManifestEntry,
  CategoryType,
  ChangeRecord,
  ChecklistItem,
  GroundTruthCase,
  ImportedRunResult,
} from "../types/satya";

export const FIELD_LABELS: Record<string, string> = {
  submission_deadline: "Submission Deadline",
  bid_opening_date: "Technical Bid Opening",
  emd_amount: "Earnest Money Deposit (EMD)",
  performance_security: "Performance Security",
  minimum_turnover: "Minimum Annual Turnover",
  experience_requirement: "Prior Experience",
  technical_eligibility: "Technical Eligibility",
  required_documents: "Mandatory Documents",
  submission_method: "Submission Procedure",
};

export const FIELD_CATEGORY: Record<string, CategoryType> = {
  submission_deadline: "deadline",
  bid_opening_date: "deadline",
  emd_amount: "financial",
  performance_security: "financial",
  minimum_turnover: "eligibility",
  experience_requirement: "eligibility",
  technical_eligibility: "eligibility",
  required_documents: "documentation",
  submission_method: "submission",
};

export function categoryToChecklistGroup(cat: CategoryType): ChecklistItem["group"] {
  switch (cat) {
    case "financial":
      return "Financial preparation";
    case "documentation":
      return "Documentation";
    case "eligibility":
      return "Eligibility reassessment";
    case "submission":
    case "deadline":
      return "Submission scheduling";
  }
}

export function deriveImpactText(change: ChangeRecord): { impact: string; action: string } {
  const label = FIELD_LABELS[change.field_name] ?? change.field_name;
  if (change.recommended_action) {
    return {
      impact: `${label} revised from "${change.previous_value ?? "not specified"}" to "${change.revised_value ?? "not specified"}".`,
      action: change.recommended_action,
    };
  }
  switch (change.category) {
    case "deadline":
      return {
        impact: `Timeline for ${label} shifted to ${change.revised_value ?? "revised date"}.`,
        action: `Update internal bid calendar and portal schedule to ${change.revised_value ?? "the revised date"}.`,
      };
    case "financial":
      return {
        impact: `Financial obligation (${label}) updated to ${change.revised_value ?? "new amount"}.`,
        action: `Arrange revised ${label} (${change.revised_value ?? "new value"}) and verify payment instrument.`,
      };
    case "eligibility":
      return {
        impact: `Qualification threshold (${label}) revised to ${change.revised_value ?? "new requirement"}.`,
        action: `Reassess bidder credentials and work-completion certificates against: ${change.revised_value ?? "revised criteria"}.`,
      };
    case "documentation":
      return {
        impact: `Document checklist updated: ${change.revised_value ?? "additional certificate"}.`,
        action: `Obtain, validate, and attach newly required certificates before upload.`,
      };
    case "submission":
      return {
        impact: `Bid delivery procedure changed to: ${change.revised_value ?? "updated method"}.`,
        action: `Update bid packaging and portal/DSC submission workflow accordingly.`,
      };
  }
}

export function buildChecklist(
  gt: GroundTruthCase,
  importedRun?: ImportedRunResult | null
): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  const changes = importedRun ? importedRun.confirmed_amendments : gt.expected_changes;
  const conflicts = importedRun ? importedRun.unresolved_conflicts : gt.expected_conflicts;
  const missing = importedRun ? importedRun.missing_information : gt.expected_missing;

  changes.forEach((ch, idx) => {
    const { action } = deriveImpactText(ch);
    items.push({
      id: `chg-${idx}-${ch.field_name}`,
      group: categoryToChecklistGroup(ch.category),
      field_name: ch.field_name,
      action,
      docStatus: "VERIFIED_CHANGE",
    });
  });

  conflicts.forEach((c, idx) => {
    items.push({
      id: `conf-${idx}-${c.field_name}`,
      group: "Human review",
      field_name: c.field_name,
      action: `Resolve conflict on ${FIELD_LABELS[c.field_name] ?? c.field_name}: ${c.reason}`,
      docStatus: "NEEDS_REVIEW",
    });
  });

  missing.forEach((m, idx) => {
    items.push({
      id: `miss-${idx}-${m.field_name}`,
      group: "Human review",
      field_name: m.field_name,
      action: `Obtain missing evidence for ${FIELD_LABELS[m.field_name] ?? m.field_name}: ${m.reason}`,
      docStatus: "MISSING_EVIDENCE",
    });
  });

  return items;
}

export function validateImportedRun(raw: unknown): ImportedRunResult {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid JSON object.");
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.case_id !== "string" || !obj.case_id.trim()) {
    throw new Error("Missing required field: case_id");
  }
  if (typeof obj.overall_decision !== "string") {
    throw new Error("Missing required field: overall_decision");
  }
  const allowedDecisions = new Set(["RESOLVED", "REVIEW REQUIRED", "INCOMPLETE"]);
  const dec = obj.overall_decision.toUpperCase().trim();
  if (!allowedDecisions.has(dec)) {
    throw new Error(`Invalid overall_decision: ${obj.overall_decision}`);
  }
  return {
    case_id: obj.case_id.trim(),
    system: obj.system === "baseline" ? "baseline" : "satya",
    provenance: typeof obj.provenance === "string" ? obj.provenance : "manual_playground_capture",
    credits_used: typeof obj.credits_used === "number" ? obj.credits_used : undefined,
    execution_seconds: typeof obj.execution_seconds === "number" ? obj.execution_seconds : undefined,
    tender_reference: typeof obj.tender_reference === "string" ? obj.tender_reference : null,
    overall_decision: dec as ImportedRunResult["overall_decision"],
    current_requirements:
      obj.current_requirements && typeof obj.current_requirements === "object"
        ? (obj.current_requirements as Record<string, string | null>)
        : {},
    confirmed_amendments: Array.isArray(obj.confirmed_amendments)
      ? (obj.confirmed_amendments as ChangeRecord[])
      : [],
    unresolved_conflicts: Array.isArray(obj.unresolved_conflicts)
      ? (obj.unresolved_conflicts as ImportedRunResult["unresolved_conflicts"])
      : [],
    missing_information: Array.isArray(obj.missing_information)
      ? (obj.missing_information as ImportedRunResult["missing_information"])
      : [],
  };
}

export async function fetchManifest(): Promise<CaseManifestEntry[]> {
  const res = await fetch("/data/manifests/satyabench_manifest.json");
  if (!res.ok) throw new Error("Failed to load SATYABENCH manifest.");
  const data = await res.json();
  return data.cases as CaseManifestEntry[];
}

export async function fetchGroundTruth(caseId: string): Promise<GroundTruthCase> {
  const path = caseId.startsWith("X-")
    ? `/data/satyabench_x_gt/${caseId}.json`
    : caseId.startsWith("FINAL-")
      ? `/data/native_final_challenge/ground_truth/${caseId}.json`
      : `/data/ground_truth/${caseId}.json`;
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ground truth for ${caseId}.`);
  return (await res.json()) as GroundTruthCase;
}

export function getApiBaseUrl(): string | null {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (configured) return configured.replace(/\/$/, "");
  if (
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
  ) {
    return "http://127.0.0.1:8000";
  }
  return null;
}
