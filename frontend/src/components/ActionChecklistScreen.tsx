import React from "react";
import { AlertTriangle, CheckSquare, Download, FileCheck2, History, RotateCcw, Square, Zap } from "lucide-react";
import type { ChangeRecord, ConflictRecord, GroundTruthCase, ImportedRunResult } from "../types/satya";
import type { BidderProfile } from "../utils/bidderTwin";
import type { ConsequenceBundle } from "../utils/consequenceEngine";
import { getApiBaseUrl } from "../utils/satyaData";
import type { ShockwaveTask, TaskHistoryEntry } from "../utils/shockwave";

interface Props {
  activeCase: GroundTruthCase;
  importedRun?: ImportedRunResult | null;
  bidderProfile: BidderProfile;
  consequenceBundle: ConsequenceBundle;
  changes: ChangeRecord[];
  conflicts: ConflictRecord[];
  missing: ConflictRecord[];
  currentReqs: Record<string, string | null>;
  history: TaskHistoryEntry[];
  onToggleTask: (task: ShockwaveTask) => void;
  onTriggerShockwave: () => void;
  onJumpToEvidence: (field: string, page: number) => void;
}

const SECTIONS: Array<{
  id: ShockwaveTask["status"];
  title: string;
  subtitle: string;
}> = [
  { id: "reopened", title: "Needs attention", subtitle: "Reopened because a confirmed amendment changed the requirement." },
  { id: "pending", title: "Ready", subtitle: "Confirmed requirements ready for preparation." },
  { id: "completed", title: "Completed", subtitle: "Marked complete and unaffected by later amendments." },
  { id: "review_flagged", title: "Requires clarification", subtitle: "Unresolved conflicts or missing evidence — do not finalize until clarified." },
];

export function ActionChecklistScreen({
  activeCase,
  importedRun,
  bidderProfile,
  consequenceBundle,
  changes,
  conflicts,
  missing,
  currentReqs,
  history,
  onToggleTask,
  onTriggerShockwave,
  onJumpToEvidence,
}: Props) {
  const tasks = consequenceBundle.updatedTasks;
  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const reopenedCount = tasks.filter((t) => t.status === "reopened").length;
  const combinedHistory = [...consequenceBundle.newHistory, ...history];

  const exportJson = () => {
    const payload = {
      report_title: "SATYA Bid Readiness Report",
      case_id: activeCase.case_id,
      tender_reference: activeCase.tender_reference,
      documents_processed: activeCase.documents,
      exported_at: new Date().toISOString(),
      overall_decision: importedRun?.overall_decision ?? activeCase.expected_decision,
      confirmed_effective_requirements: currentReqs,
      amendment_register: changes,
      unresolved_issues: [...conflicts, ...missing],
      bidder_profile: bidderProfile.name,
      checklist: tasks,
      history: combinedHistory,
      limitations:
        "Advisory bid readiness report only. Does not constitute official government certification or guaranteed legal eligibility.",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeCase.case_id}_bid_readiness_report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = async () => {
    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      window.print();
      return;
    }
    try {
      const res = await fetch(`${apiBase}/api/report/pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          case_id: activeCase.case_id,
          tender_reference: activeCase.tender_reference,
          documents_processed: activeCase.documents,
          overall_decision: importedRun?.overall_decision ?? activeCase.expected_decision,
          confirmed_effective_requirements: currentReqs,
          amendment_register: changes,
          unresolved_issues: [...conflicts, ...missing],
          bidder_profile: bidderProfile.name,
          checklist: tasks,
        }),
      });
      if (!res.ok) throw new Error("PDF unavailable");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${activeCase.case_id}_bid_readiness_report.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      window.print();
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 satya-surface">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-semibold text-[#17212B]">
              <FileCheck2 className="h-5 w-5 text-[#183B56]" />
              Action Checklist
            </h1>
            <p className="mt-1 text-xs text-[#64748B]">
              {completedCount} of {tasks.length} complete
              {reopenedCount > 0 ? ` · ${reopenedCount} reopened by amendment` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTriggerShockwave}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#B45309]/30 bg-[#B45309]/10 px-3 py-2 text-xs font-medium text-[#B45309] hover:bg-[#B45309]/15"
            >
              <Zap className="h-3.5 w-3.5" />
              Simulate amendment update
            </button>
            <button
              type="button"
              onClick={exportPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#183B56] px-3 py-2 text-xs font-medium text-white hover:bg-[#122D42]"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF report
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#17212B] hover:bg-[#FAFAF9]"
            >
              <Download className="h-3.5 w-3.5 text-[#64748B]" />
              Export JSON
            </button>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-[#E2E8F0] bg-[#FAFAF9] p-6 text-center text-xs text-[#64748B]">
            No amendment-driven tasks or review flags for this tender. Proceed with standard bid preparation.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {SECTIONS.map((sec) => {
              const items = tasks.filter((t) => t.status === sec.id);
              if (items.length === 0) return null;
              return (
                <div key={sec.id} className="rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] p-4 space-y-3">
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#17212B]">
                      {sec.title} ({items.length})
                    </h2>
                    <p className="text-[11px] text-[#64748B]">{sec.subtitle}</p>
                  </div>

                  <div className="space-y-2">
                    {items.map((item) => {
                      const done = item.status === "completed";
                      const reopened = item.status === "reopened";
                      const flagged = item.status === "review_flagged";
                      return (
                        <div
                          key={item.id}
                          className={`rounded-lg border bg-[#FFFFFF] p-3 text-xs transition ${
                            reopened ? "border-[#B45309]/40" : "border-[#E2E8F0]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onToggleTask(item)}
                            className="flex w-full items-start gap-2.5 text-left"
                          >
                            {done ? (
                              <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                            ) : reopened ? (
                              <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                            ) : flagged ? (
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                            ) : (
                              <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
                            )}
                            <div className="flex-1">
                              <div className={done ? "line-through text-[#64748B]" : "font-medium text-[#17212B]"}>
                                {item.title}
                              </div>
                              {item.reopenedReason && (
                                <p className="mt-1 text-[11px] text-[#B45309]">{item.reopenedReason}</p>
                              )}
                              {item.baselineValue && item.effectiveValue && item.baselineValue !== item.effectiveValue && (
                                <p className="mt-1 text-[11px] text-[#64748B]">
                                  Previous: {item.baselineValue} → Current: {item.effectiveValue}
                                </p>
                              )}
                            </div>
                          </button>

                          {item.evidencePage && (
                            <div className="mt-2 pl-6">
                              <button
                                type="button"
                                onClick={() => onJumpToEvidence(item.field_name, item.evidencePage ?? 1)}
                                className="text-[11px] font-medium text-[#183B56] hover:underline"
                              >
                                View source evidence (Page {item.evidencePage})
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {combinedHistory.length > 0 && (
          <div className="mt-6 rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] p-4">
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#17212B]">
              <History className="h-3.5 w-3.5 text-[#183B56]" />
              Task update log
            </h3>
            <ul className="space-y-1 font-mono text-[11px] text-[#64748B]">
              {combinedHistory.slice(0, 6).map((h, i) => (
                <li key={i}>
                  [{h.timestamp}] {h.event}: {h.detail}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
