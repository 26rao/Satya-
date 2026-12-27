import type { ChangeRecord, ConflictRecord } from "../types/satya";
import { evaluateBidderTwin, type BidderProfile, type TwinFinding } from "./bidderTwin";
import { applyAmendmentShockwave, type ShockwaveTask, type TaskHistoryEntry } from "./shockwave";

export interface TraceabilityLink {
  sourceDocument: string;
  page: number | null;
  extractedClaim: string | null;
  previousRequirement: string | null;
  revisedRequirement: string | null;
  bidderImpact: string;
  recommendedAction: string;
}

export interface ConsequenceBundle {
  confirmedRequirementChanges: ChangeRecord[];
  quarantinedUnresolved: ConflictRecord[];
  bidderCompatibility: TwinFinding[];
  financialShortfalls: TwinFinding[];
  updatedTasks: ShockwaveTask[];
  newHistory: TaskHistoryEntry[];
  traceabilityChains: TraceabilityLink[];
}

/**
 * Unified Tender Consequence Engine:
 * Connects confirmed amendments -> Bidder Digital Twin -> Amendment Shockwave.
 * Unresolved/conflicting fields are quarantined and NEVER trigger confirmed downstream recalculations.
 */
export function computeTenderConsequences(params: {
  documents: string[];
  originalRequirements: Record<string, string | null>;
  currentRequirements: Record<string, string | null>;
  changes: ChangeRecord[];
  conflicts: ConflictRecord[];
  missing: ConflictRecord[];
  bidderProfile: BidderProfile;
  tasks: ShockwaveTask[];
  completedMap: Record<string, boolean>;
  acknowledgedBaseline: Record<string, string | null>;
  shockwaveActive: boolean;
}): ConsequenceBundle {
  const {
    documents,
    originalRequirements,
    currentRequirements,
    changes,
    conflicts,
    missing,
    bidderProfile,
    tasks,
    completedMap,
    acknowledgedBaseline,
    shockwaveActive,
  } = params;

  const unresolvedSet = new Set([
    ...conflicts.map((c) => c.field_name),
    ...missing.map((m) => m.field_name),
  ]);

  // Quarantine any requirement or change whose field is unresolved/conflicted
  const safeChanges = changes.filter((c) => !unresolvedSet.has(c.field_name));
  const safeCurrentReqs: Record<string, string | null> = { ...currentRequirements };
  unresolvedSet.forEach((f) => {
    if (f in safeCurrentReqs) safeCurrentReqs[f] = null;
  });

  const twinFindings = evaluateBidderTwin(bidderProfile, originalRequirements, safeCurrentReqs);
  const financialShortfalls = twinFindings.filter((f) => f.kind === "FUNDING_SHORTFALL");

  const shockwave = shockwaveActive
    ? applyAmendmentShockwave(tasks, completedMap, acknowledgedBaseline, safeChanges, conflicts, missing)
    : { updatedTasks: tasks, newHistory: [] as TaskHistoryEntry[] };

  const traceabilityChains: TraceabilityLink[] = safeChanges.map((ch) => {
    const pageIdx = (ch.amendment_page ?? 1) - 1;
    const srcDoc = documents[pageIdx] ?? (ch.amendment_page ? `Bundle Page ${ch.amendment_page}` : "Original Tender");
    const relatedTwin = twinFindings.find((f) => f.field === ch.field_name);
    return {
      sourceDocument: srcDoc,
      page: ch.amendment_page ?? null,
      extractedClaim: ch.supporting_quote ?? null,
      previousRequirement: ch.previous_value,
      revisedRequirement: ch.revised_value,
      bidderImpact: relatedTwin ? relatedTwin.summary : `Requirement '${ch.field_name}' updated.`,
      recommendedAction: ch.recommended_action ?? `Update preparation for ${ch.field_name}.`,
    };
  });

  return {
    confirmedRequirementChanges: safeChanges,
    quarantinedUnresolved: [...conflicts, ...missing],
    bidderCompatibility: twinFindings,
    financialShortfalls,
    updatedTasks: shockwave.updatedTasks,
    newHistory: shockwave.newHistory,
    traceabilityChains,
  };
}
