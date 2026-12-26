import type { ChangeRecord, ConflictRecord } from "../types/satya";

export interface ShockwaveTask {
  id: string;
  field_name: string;
  group:
    | "Financial preparation"
    | "Documentation"
    | "Eligibility reassessment"
    | "Submission scheduling"
    | "Human review";
  title: string;
  baselineValue: string | null;
  effectiveValue: string | null;
  status: "pending" | "completed" | "reopened" | "review_flagged";
  reopenedReason?: string;
  evidencePage?: number | null;
  evidenceQuote?: string | null;
}

export interface TaskHistoryEntry {
  timestamp: string;
  taskId: string;
  event: "COMPLETED" | "REOPENED_BY_AMENDMENT" | "FLAGGED_UNRESOLVED";
  detail: string;
}

export function applyAmendmentShockwave(
  tasks: ShockwaveTask[],
  completedMap: Record<string, boolean>,
  acknowledgedBaseline: Record<string, string | null>,
  changes: ChangeRecord[],
  conflicts: ConflictRecord[],
  missing: ConflictRecord[]
): { updatedTasks: ShockwaveTask[]; newHistory: TaskHistoryEntry[] } {
  const changeByField = new Map(changes.map((c) => [c.field_name, c]));
  const conflictFields = new Set(conflicts.map((c) => c.field_name));
  const missingFields = new Set(missing.map((m) => m.field_name));
  const now = new Date().toLocaleTimeString();
  const newHistory: TaskHistoryEntry[] = [];

  const updatedTasks = tasks.map((t) => {
    const ch = changeByField.get(t.field_name);
    const isConflicted = conflictFields.has(t.field_name) || missingFields.has(t.field_name);
    const wasCompleted = Boolean(completedMap[t.id]);
    const ackVal = acknowledgedBaseline[t.id];

    if (isConflicted) {
      if (wasCompleted) {
        newHistory.push({
          timestamp: now,
          taskId: t.id,
          event: "FLAGGED_UNRESOLVED",
          detail: `Task '${t.title}' flagged for human review due to unresolved conflict/missing evidence.`,
        });
      }
      return {
        ...t,
        status: "review_flagged" as const,
        reopenedReason: "Unresolved conflict or missing evidence requires procurement officer review.",
      };
    }

    if (ch && wasCompleted && ackVal !== ch.revised_value) {
      const reason = `Reopened: '${t.field_name}' changed from "${ch.previous_value ?? "unspecified"}" to "${ch.revised_value ?? "unspecified"}" (Page ${ch.amendment_page ?? "?"}).`;
      newHistory.push({
        timestamp: now,
        taskId: t.id,
        event: "REOPENED_BY_AMENDMENT",
        detail: reason,
      });
      return {
        ...t,
        effectiveValue: ch.revised_value,
        status: "reopened" as const,
        reopenedReason: reason,
        evidencePage: ch.amendment_page,
        evidenceQuote: ch.supporting_quote ?? null,
      };
    }

    return {
      ...t,
      effectiveValue: ch ? ch.revised_value : t.baselineValue,
      status: wasCompleted ? ("completed" as const) : ("pending" as const),
      evidencePage: ch?.amendment_page ?? t.evidencePage,
      evidenceQuote: ch?.supporting_quote ?? t.evidenceQuote,
    };
  });

  return { updatedTasks, newHistory };
}
