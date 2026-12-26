import React, { useState } from "react";
import { GitBranch, SlidersHorizontal } from "lucide-react";
import type { CaseManifestEntry, GroundTruthCase, ImportedRunResult } from "../types/satya";
import { FIELD_LABELS } from "../utils/satyaData";
import { DecisionBadge, ProvenanceBadge } from "./StatusBadge";

interface Props {
  manifest: CaseManifestEntry[];
  activeCase: GroundTruthCase;
  onSelectCase: (caseId: string) => void;
  satyaRun?: ImportedRunResult | null;
  baselineRun?: ImportedRunResult | null;
}

const LAB_SCENARIOS = [
  { label: "Explicit Deadline Amendment", caseId: "DEV-02" },
  { label: "Partial Revision (Preserves Prior)", caseId: "DEV-03" },
  { label: "Conflicting Amendments", caseId: "DEV-04" },
  { label: "Missing Evidence / Referenced Doc", caseId: "TEST-11" },
  { label: "Semantic Distractor (Dates)", caseId: "TEST-07" },
  { label: "Changed Financial Requirement", caseId: "TEST-02" },
];

export function EvidenceLabScreen({
  activeCase,
  onSelectCase,
  satyaRun,
  baselineRun,
}: Props) {
  const [sliderPos, setSliderPos] = useState(50);

  return (
    <div className="space-y-4">
      {/* Scenario Selector */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#263244] bg-[#111827] p-3">
        <span className="text-xs font-semibold text-slate-300 mr-2">Lab Scenarios:</span>
        {LAB_SCENARIOS.map((sc) => (
          <button
            key={sc.caseId}
            type="button"
            onClick={() => onSelectCase(sc.caseId)}
            className={`rounded-md px-2.5 py-1 text-xs transition ${
              activeCase.case_id === sc.caseId
                ? "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/40"
                : "bg-[#090D14] text-slate-400 border border-[#263244] hover:text-slate-200"
            }`}
          >
            {sc.caseId}: {sc.label}
          </button>
        ))}
      </div>

      {/* Before / After Document Comparison Slider */}
      <div className="rounded-lg border border-[#263244] bg-[#111827] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#2DD4BF]" />
            <h2 className="text-sm font-semibold">Before / After Document Comparison</h2>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Original (P1)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              aria-label="Before and after comparison slider"
              className="accent-[#2DD4BF]"
            />
            <span>Latest (P{activeCase.total_pages})</span>
          </div>
        </div>

        <div className="relative h-[380px] w-full overflow-hidden rounded-md border border-[#263244] bg-[#090D14]">
          <iframe
            src={`/${activeCase.bundle_pdf}#page=${activeCase.total_pages}`}
            title="After document"
            className="h-full w-full"
          />
          <div
            className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-[#2DD4BF] bg-[#090D14]"
            style={{ width: `${sliderPos}%` }}
          >
            <iframe
              src={`/${activeCase.bundle_pdf}#page=1`}
              title="Before document"
              className="h-full w-[900px] max-w-none"
            />
          </div>
        </div>
      </div>

      {/* Baseline vs SATYA & Temporal Evidence Graph */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-[#263244] bg-[#111827] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Baseline vs SATYA Output</h3>
            <ProvenanceBadge
              provenance={satyaRun?.provenance ?? "synthetic_benchmark_reference"}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-[#263244] bg-[#090D14] p-3 text-xs">
              <div className="mb-2 font-semibold text-slate-300">Baseline (Direct Patram)</div>
              {baselineRun ? (
                <div className="space-y-2">
                  <DecisionBadge decision={baselineRun.overall_decision} />
                  <p className="font-mono text-[11px] text-slate-400">
                    Amendments: {baselineRun.confirmed_amendments.length} | Credits:{" "}
                    {baselineRun.credits_used ?? "—"}
                  </p>
                </div>
              ) : (
                <p className="text-slate-400">
                  No recorded Baseline run imported for {activeCase.case_id} yet.
                </p>
              )}
            </div>

            <div className="rounded-md border border-[#2DD4BF]/30 bg-[#090D14] p-3 text-xs">
              <div className="mb-2 font-semibold text-[#2DD4BF]">SATYA Workflow</div>
              {satyaRun ? (
                <div className="space-y-2">
                  <DecisionBadge decision={satyaRun.overall_decision} />
                  <p className="font-mono text-[11px] text-slate-400">
                    Amendments: {satyaRun.confirmed_amendments.length} | Credits:{" "}
                    {satyaRun.credits_used ?? "—"}
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <DecisionBadge decision={activeCase.expected_decision} />
                  <p className="text-[11px] text-slate-400">
                    Showing SATYABENCH expected outcome. Import a Playground run JSON on the
                    Evaluation tab to inspect live/recorded Patram output.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#263244] bg-[#111827] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[#2DD4BF]" />
            <h3 className="text-sm font-semibold">Temporal Evidence Graph</h3>
          </div>
          <div className="space-y-2 text-xs">
            {activeCase.expected_changes.map((ch, i) => (
              <div
                key={i}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#263244] bg-[#090D14] px-3 py-2"
              >
                <span className="font-mono text-slate-300">
                  P{ch.amendment_page ?? "?"} ──[{ch.relationship ?? "SUPERSEDES"}]──▶ P
                  {ch.original_page ?? 1}
                </span>
                <span className="text-slate-400">
                  {FIELD_LABELS[ch.field_name] ?? ch.field_name}
                </span>
              </div>
            ))}
            {activeCase.expected_conflicts.map((c, i) => (
              <div
                key={`c-${i}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-3 py-2"
              >
                <span className="font-mono text-[#FBBF24]">CONTRADICTS / UNRESOLVED</span>
                <span className="text-slate-200">{c.reason}</span>
              </div>
            ))}
            {activeCase.expected_missing.map((m, i) => (
              <div
                key={`m-${i}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#FB7185]/30 bg-[#FB7185]/10 px-3 py-2"
              >
                <span className="font-mono text-[#FB7185]">MISSING EVIDENCE</span>
                <span className="text-slate-200">{m.reason}</span>
              </div>
            ))}
            {activeCase.expected_changes.length === 0 &&
              activeCase.expected_conflicts.length === 0 &&
              activeCase.expected_missing.length === 0 && (
                <div className="rounded border border-[#263244] bg-[#090D14] px-3 py-2 font-mono text-slate-400">
                  P1 ──[SUPPORTS / UNCHANGED]──▶ All 9 tender fields remain in original force.
                </div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}
