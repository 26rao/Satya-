import React, { useEffect, useMemo, useState } from "react";
import { Background, Controls, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { AlertTriangle, CheckSquare, Download, FileCheck2, History, RotateCcw, Square, Zap } from "lucide-react";
import type { ChangeRecord, ChecklistItem, GroundTruthCase, ImportedRunResult } from "../types/satya";
import { FICTIONAL_BIDDER_PRESETS, type BidderProfile } from "../utils/bidderTwin";
import { buildChecklist, deriveImpactText, FIELD_LABELS } from "../utils/satyaData";
import { computeTenderConsequences } from "../utils/consequenceEngine";
import { type ShockwaveTask, type TaskHistoryEntry } from "../utils/shockwave";
import { BidderTwinPanel } from "./BidderTwinPanel";

interface Props {
  activeCase: GroundTruthCase;
  importedRun?: ImportedRunResult | null;
  onJumpToEvidence: (field: string, page: number) => void;
}

const GROUPS: ChecklistItem["group"][] = [
  "Financial preparation",
  "Documentation",
  "Eligibility reassessment",
  "Submission scheduling",
  "Human review",
];

export function ImpactMapScreen({ activeCase, importedRun, onJumpToEvidence }: Props) {
  const changes: ChangeRecord[] = importedRun
    ? importedRun.confirmed_amendments
    : activeCase.expected_changes;
  const conflicts = importedRun
    ? importedRun.unresolved_conflicts
    : activeCase.expected_conflicts;
  const missing = importedRun
    ? importedRun.missing_information
    : activeCase.expected_missing;
  const currentReqs = importedRun
    ? importedRun.current_requirements
    : activeCase.expected_current_requirements;

  const checklist = useMemo(() => buildChecklist(activeCase, importedRun), [activeCase, importedRun]);

  const storageKey = `satya_checklist_${activeCase.case_id}`;
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [ackBaseline, setAckBaseline] = useState<Record<string, string | null>>({});
  const [history, setHistory] = useState<TaskHistoryEntry[]>([]);
  const [shockwaveActive, setShockwaveActive] = useState<boolean>(false);
  const [bidderProfile, setBidderProfile] = useState<BidderProfile>(FICTIONAL_BIDDER_PRESETS[0]);
  const [selectedChange, setSelectedChange] = useState<ChangeRecord | null>(changes[0] ?? null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setCompleted(saved ? JSON.parse(saved) : {});
    } catch {
      setCompleted({});
    }
    setAckBaseline({});
    setShockwaveActive(false);
    setHistory([]);
    setSelectedChange(changes[0] ?? null);
  }, [activeCase.case_id, storageKey, changes]);

  const baseTasks: ShockwaveTask[] = useMemo(
    () =>
      checklist.map((item) => ({
        id: item.id,
        field_name: item.field_name,
        group: item.group,
        title: item.action,
        baselineValue: activeCase.original_requirements[item.field_name] ?? null,
        effectiveValue: currentReqs[item.field_name] ?? null,
        status: completed[item.id] ? "completed" : "pending",
      })),
    [checklist, activeCase.original_requirements, currentReqs, completed]
  );

  const consequenceBundle = useMemo(
    () =>
      computeTenderConsequences({
        documents: activeCase.documents,
        originalRequirements: activeCase.original_requirements,
        currentRequirements: currentReqs,
        changes,
        conflicts,
        missing,
        bidderProfile,
        tasks: baseTasks,
        completedMap: completed,
        acknowledgedBaseline: ackBaseline,
        shockwaveActive,
      }),
    [
      activeCase.documents,
      activeCase.original_requirements,
      currentReqs,
      changes,
      conflicts,
      missing,
      bidderProfile,
      baseTasks,
      completed,
      ackBaseline,
      shockwaveActive,
    ]
  );

  const tasks = consequenceBundle.updatedTasks;
  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const reopenedCount = tasks.filter((t) => t.status === "reopened").length;
  const flaggedCount = tasks.filter((t) => t.status === "review_flagged").length;

  const toggleItem = (task: ShockwaveTask) => {
    const nextDone = task.status !== "completed";
    setCompleted((prev) => {
      const next = { ...prev, [task.id]: nextDone };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    if (nextDone) {
      setAckBaseline((prev) => ({
        ...prev,
        [task.id]: shockwaveActive ? task.effectiveValue : task.baselineValue,
      }));
      setHistory((prev) => [
        {
          timestamp: new Date().toLocaleTimeString(),
          taskId: task.id,
          event: "COMPLETED",
          detail: `Marked complete: ${task.title}`,
        },
        ...prev,
      ]);
    }
  };

  const triggerShockwave = () => {
    // Acknowledge original baseline for any completed items that weren't yet tracked
    const acks: Record<string, string | null> = { ...ackBaseline };
    tasks.forEach((t) => {
      if (completed[t.id] && !(t.id in acks)) {
        acks[t.id] = activeCase.original_requirements[t.field_name] ?? null;
      }
    });
    setAckBaseline(acks);
    setShockwaveActive(true);
  };

  const { nodes, edges } = useMemo(() => {
    const n: Node[] = [];
    const e: Edge[] = [];
    if (changes.length === 0) {
      n.push({
        id: "empty",
        position: { x: 180, y: 80 },
        data: { label: "No confirmed field amendments (check Human Review items if flagged)" },
        style: {
          background: "#090D14",
          color: "#94A3B8",
          border: "1px solid #263244",
          borderRadius: 8,
          padding: 12,
          width: 340,
          fontSize: 12,
        },
      });
      return { nodes: n, edges: e };
    }

    changes.forEach((ch, idx) => {
      const y = idx * 120 + 20;
      const { impact, action } = deriveImpactText(ch);
      const docId = `doc-${idx}`;
      const reqId = `req-${idx}`;
      const impId = `imp-${idx}`;
      const actId = `act-${idx}`;

      const baseStyle = {
        background: "#090D14",
        color: "#F1F5F9",
        border: "1px solid #263244",
        borderRadius: 8,
        padding: 10,
        fontSize: 11,
        width: 195,
      };

      n.push(
        {
          id: docId,
          position: { x: 10, y },
          data: { label: `Corrigendum (Page ${ch.amendment_page ?? "?"})` },
          style: { ...baseStyle, borderColor: "#2DD4BF" },
        },
        {
          id: reqId,
          position: { x: 240, y },
          data: { label: `${FIELD_LABELS[ch.field_name] ?? ch.field_name}: ${ch.revised_value ?? "Updated"}` },
          style: baseStyle,
        },
        {
          id: impId,
          position: { x: 470, y },
          data: { label: impact },
          style: baseStyle,
        },
        {
          id: actId,
          position: { x: 700, y },
          data: { label: action },
          style: { ...baseStyle, borderColor: "#34D399" },
        }
      );

      e.push(
        { id: `e1-${idx}`, source: docId, target: reqId, style: { stroke: "#2DD4BF" } },
        { id: `e2-${idx}`, source: reqId, target: impId, style: { stroke: "#64748B" } },
        { id: `e3-${idx}`, source: impId, target: actId, style: { stroke: "#34D399" } }
      );
    });

    return { nodes: n, edges: e };
  }, [changes]);

  const exportReport = () => {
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
      history: [...consequenceBundle.newHistory, ...history],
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

  const exportPdfReport = async () => {
    const payload = {
      case_id: activeCase.case_id,
      tender_reference: activeCase.tender_reference,
      documents_processed: activeCase.documents,
      overall_decision: importedRun?.overall_decision ?? activeCase.expected_decision,
      confirmed_effective_requirements: currentReqs,
      amendment_register: changes,
      unresolved_issues: [...conflicts, ...missing],
      bidder_profile: bidderProfile.name,
      checklist: tasks,
    };
    const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "http://127.0.0.1:8000";
    try {
      const res = await fetch(`${apiBase}/api/report/pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("PDF generation unavailable");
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

  const combinedHistory = [...consequenceBundle.newHistory, ...history];

  return (
    <div className="space-y-4">
      {/* Tender Consequence Engine Summary */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-lg border border-[#263244] bg-[#111827] p-3 text-xs">
          <div className="text-slate-400">Confirmed Req Changes</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#2DD4BF]">
            {consequenceBundle.confirmedRequirementChanges.length}
          </div>
          <div className="text-[11px] text-slate-500">
            {consequenceBundle.quarantinedUnresolved.length} quarantined
          </div>
        </div>
        <div className="rounded-lg border border-[#263244] bg-[#111827] p-3 text-xs">
          <div className="text-slate-400">Bidder Compatibility</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#34D399]">
            {consequenceBundle.bidderCompatibility.filter((f) => f.kind === "COMPATIBLE").length}/
            {consequenceBundle.bidderCompatibility.length}
          </div>
          <div className="text-[11px] text-slate-500">Checks vs confirmed reqs</div>
        </div>
        <div className="rounded-lg border border-[#263244] bg-[#111827] p-3 text-xs">
          <div className="text-slate-400">Actual Financial Shortfall</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#FB7185]">
            {consequenceBundle.financialShortfalls.length}
          </div>
          <div className="text-[11px] text-slate-500">Budget / threshold gaps</div>
        </div>
        <div className="rounded-lg border border-[#263244] bg-[#111827] p-3 text-xs">
          <div className="text-slate-400">Operational Tasks</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#FBBF24]">
            {tasks.length - completedCount} active
          </div>
          <div className="text-[11px] text-slate-500">
            {reopenedCount} reopened · {completedCount} done
          </div>
        </div>
      </div>

      {/* Bidder Digital Twin */}
      <BidderTwinPanel
        profile={bidderProfile}
        onChangeProfile={setBidderProfile}
        originalReqs={activeCase.original_requirements}
        currentReqs={currentReqs}
      />

      {/* Change Impact Graph */}
      <div className="rounded-lg border border-[#263244] bg-[#111827] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Change Impact Map</h2>
            <p className="text-xs text-slate-400">
              Document Amendment → Changed Requirement → Practical Bidder Impact → Recommended Action
            </p>
          </div>
          {selectedChange && (
            <button
              type="button"
              onClick={() =>
                onJumpToEvidence(selectedChange.field_name, selectedChange.amendment_page ?? 1)
              }
              className="rounded-md border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-3 py-1.5 text-xs font-medium text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
            >
              Inspect Supporting Page (P{selectedChange.amendment_page ?? 1})
            </button>
          )}
        </div>

        <div className="h-[300px] w-full rounded-md border border-[#263244] bg-[#090D14]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            fitView
            onNodeClick={(_, node) => {
              const idxMatch = node.id.match(/-(\d+)$/);
              if (idxMatch) {
                const idx = Number(idxMatch[1]);
                if (changes[idx]) setSelectedChange(changes[idx]);
              }
            }}
          >
            <Background color="#1E293B" gap={20} />
            <Controls />
          </ReactFlow>
        </div>
      </div>

      {/* Amendment Shockwave & Actionable Checklist */}
      <div className="rounded-lg border border-[#263244] bg-[#111827] p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <FileCheck2 className="h-4 w-4 text-[#34D399]" />
              Amendment Shockwave & Bidder Action Checklist
            </h2>
            <p className="text-xs text-slate-400">
              Progress: {completedCount}/{tasks.length} complete
              {reopenedCount > 0 && ` · ${reopenedCount} reopened by amendment`}
              {flaggedCount > 0 && ` · ${flaggedCount} flagged for review`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={triggerShockwave}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#FBBF24]/40 bg-[#FBBF24]/15 px-3 py-1.5 text-xs font-medium text-[#FBBF24] hover:bg-[#FBBF24]/25"
            >
              <Zap className="h-3.5 w-3.5" />
              Trigger Amendment Shockwave
            </button>
            <button
              type="button"
              onClick={exportPdfReport}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-3 py-1.5 text-xs font-medium text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
            >
              <Download className="h-3.5 w-3.5" />
              Download Bid Readiness PDF
            </button>
            <button
              type="button"
              onClick={exportReport}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#263244] bg-[#090D14] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#2DD4BF]"
            >
              <Download className="h-3.5 w-3.5 text-[#2DD4BF]" />
              Export Checklist JSON
            </button>
          </div>
        </div>

        {tasks.length === 0 ? (
          <p className="text-xs text-slate-400">
            No amendment actions or review flags for this tender. Proceed with standard submission checks.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {GROUPS.map((group) => {
              const items = tasks.filter((i) => i.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="rounded-md border border-[#263244] bg-[#090D14] p-3">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                    {group}
                  </h3>
                  <div className="space-y-2">
                    {items.map((item) => {
                      const done = item.status === "completed";
                      const reopened = item.status === "reopened";
                      const flagged = item.status === "review_flagged";
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleItem(item)}
                          className={`flex w-full items-start gap-2.5 rounded p-2 text-left text-xs hover:bg-[#111827] ${
                            reopened ? "border border-[#FBBF24]/40 bg-[#FBBF24]/5" : ""
                          }`}
                        >
                          {done ? (
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                          ) : reopened ? (
                            <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                          ) : flagged ? (
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                          )}
                          <div className="flex-1">
                            <div className={done ? "line-through text-slate-500" : "text-slate-200"}>
                              {item.title}
                            </div>
                            {item.reopenedReason && (
                              <p className="mt-1 text-[11px] text-[#FBBF24]">
                                {item.reopenedReason}
                              </p>
                            )}
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <span className="inline-block rounded bg-[#111827] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                                TASK STATUS: {item.status.toUpperCase()}
                              </span>
                              {item.evidencePage && (
                                <span
                                  role="button"
                                  tabIndex={0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onJumpToEvidence(item.field_name, item.evidencePage ?? 1);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.stopPropagation();
                                      onJumpToEvidence(item.field_name, item.evidencePage ?? 1);
                                    }
                                  }}
                                  className="rounded border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
                                >
                                  Source Evidence (P{item.evidencePage})
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {consequenceBundle.traceabilityChains.length > 0 && (
          <div className="mt-4 rounded-md border border-[#263244] bg-[#090D14] p-3">
            <h3 className="mb-2 text-xs font-semibold text-slate-300">
              Evidence-to-Impact Traceability Chain
            </h3>
            <div className="space-y-2 text-[11px]">
              {consequenceBundle.traceabilityChains.map((tr, i) => (
                <div key={i} className="rounded border border-[#263244] bg-[#111827] p-2.5">
                  <div className="font-mono text-[#2DD4BF]">
                    {tr.sourceDocument} (P{tr.page ?? "?"}) → "{tr.extractedClaim ?? "No quote"}"
                  </div>
                  <div className="mt-1 text-slate-300">
                    {tr.previousRequirement ?? "unspecified"} →{" "}
                    <span className="font-semibold text-[#34D399]">{tr.revisedRequirement}</span>
                  </div>
                  <div className="mt-1 text-slate-400">
                    Impact: {tr.bidderImpact} | Action: {tr.recommendedAction}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {combinedHistory.length > 0 && (
          <div className="mt-4 rounded-md border border-[#263244] bg-[#090D14] p-3">
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <History className="h-3.5 w-3.5 text-[#2DD4BF]" />
              Task Dependency History
            </h3>
            <ul className="space-y-1 font-mono text-[11px] text-slate-400">
              {combinedHistory.slice(0, 6).map((h, i) => (
                <li key={i}>
                  [{h.timestamp}] {h.event}: {h.detail}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
