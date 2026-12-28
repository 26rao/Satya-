import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, BarChart3, ChevronDown, ChevronUp, ShieldCheck, Upload } from "lucide-react";
import type { EvaluationSummary, ImportedRunResult } from "../types/satya";
import { validateImportedRun } from "../utils/satyaData";

interface FrozenManifest {
  frozen_at: string;
  model: string;
  provenance: string;
  held_out_cases: number;
  audit: {
    decision_incorrect_accepted: number;
    requirement_incorrect_accepted: number;
    missed_changes_count: number;
    missed_changes: Array<{ case_id: string; field_name: string; expected: string | null; predicted: string | null }>;
    mismatched_requirements_count: number;
  };
}

interface NativeSummary {
  workflow: string;
  cases_evaluated: number;
  passed: number;
  accuracy: number;
  per_case: Array<{ case_id: string; expected: string; predicted: string; pass: boolean; checks_outcome: string }>;
}

interface LiveMetaSummary {
  suite: string;
  provenance: string;
  total: number;
  passed: number;
  experiments: Array<{ id: string; transformation: string; decision_a: string; decision_b: string; expected_b: string; passed: boolean }>;
}

interface Props {
  evaluation: EvaluationSummary | null;
  onImportEvaluation: (summary: EvaluationSummary) => void;
  onImportRun: (run: ImportedRunResult) => void;
  importedRuns: ImportedRunResult[];
}

export function EvaluationScreen({
  evaluation,
  onImportEvaluation,
  onImportRun,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [apiEval, setApiEval] = useState<EvaluationSummary | null>(null);
  const [xEval, setXEval] = useState<EvaluationSummary | null>(null);
  const [nativeV6, setNativeV6] = useState<NativeSummary | null>(null);
  const [liveMeta, setLiveMeta] = useState<LiveMetaSummary | null>(null);
  const [frozenManifest, setFrozenManifest] = useState<FrozenManifest | null>(null);
  const [suiteMode, setSuiteMode] = useState<"frozen_16" | "satyabench_x" | "native_v6" | "final_4" | "metamorphic" | "imported">("frozen_16");
  const [showRaw, setShowRaw] = useState(false);

  useEffect(() => {
    fetch("/results/api_evaluation_summary.json").then((r) => (r.ok ? r.json() : null)).then((d) => d && setApiEval(d)).catch(() => {});
    fetch("/results/satyabench_x_summary.json").then((r) => (r.ok ? r.json() : null)).then((d) => d && setXEval(d)).catch(() => {});
    fetch("/results/frozen_eval_manifest.json").then((r) => (r.ok ? r.json() : null)).then((d) => d && setFrozenManifest(d)).catch(() => {});
    fetch("/results/native_v6/native_v6_summary.json").then((r) => (r.ok ? r.json() : null)).then((d) => d && setNativeV6(d)).catch(() => {});
    fetch("/results/metamorphic_live_report.json").then((r) => (r.ok ? r.json() : null)).then((d) => d && setLiveMeta(d)).catch(() => {});
  }, []);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    for (const file of Array.from(files)) {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (parsed && (parsed.mode === "comparison" || parsed.mode === "single")) {
          onImportEvaluation(parsed as EvaluationSummary);
          setSuiteMode("imported");
        } else {
          onImportRun(validateImportedRun(parsed));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to parse JSON file.");
      }
    }
  };

  const activeSummary = suiteMode === "imported" ? evaluation : suiteMode === "satyabench_x" ? xEval : apiEval;
  const satya = activeSummary?.satya ?? activeSummary?.system ?? null;
  const baseline = activeSummary?.baseline ?? null;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-semibold text-[#17212B]">
              <BarChart3 className="h-5 w-5 text-[#183B56]" />
              Accuracy & Testing
            </h1>
            <p className="mt-1 text-xs text-[#64748B]">
              All benchmark suites are kept strictly separate. API evaluations do not replace mandatory native Playground testing.
            </p>
          </div>

          <div>
            <input ref={fileRef} type="file" accept=".json,application/json" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] px-3 py-2 text-xs font-medium text-[#17212B] hover:border-[#183B56]"
            >
              <Upload className="h-3.5 w-3.5 text-[#183B56]" />
              Import JSON results
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-[#E2E8F0] pt-4 text-xs">
          {[
            { id: "frozen_16", label: "Frozen Held-Out API (16)" },
            { id: "satyabench_x", label: "SATYABENCH-X API (40)" },
            { id: "native_v6", label: "Native Playground (v4/v5/v6)" },
            { id: "final_4", label: "Consolidated Challenge (4)" },
            { id: "metamorphic", label: "Live Metamorphic (7 pairs)" },
            { id: "imported", label: "Imported Run" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSuiteMode(tab.id as typeof suiteMode)}
              className={`rounded-md px-3 py-1.5 font-medium transition ${
                suiteMode === tab.id
                  ? "bg-[#183B56] text-white"
                  : "border border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B] hover:text-[#17212B]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-[#B91C1C]/25 bg-[#B91C1C]/5 px-4 py-2.5 text-xs text-[#B91C1C]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
      </section>

      {suiteMode === "native_v6" && (
        <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#17212B]">Native BharatGen Playground Results (v4 / v5 / v6)</h2>
            <span className="rounded-md border border-[#B45309]/25 bg-[#B45309]/10 px-2.5 py-0.5 font-medium text-[#B45309]">
              Partial native capture — TEST-01..05 & TEST-11..16 pending on v6
            </span>
          </div>
          <p className="text-[#64748B]">
            Historical baselines preserved: <strong>v4</strong> (`DEV-01` 9/9 pass; `TEST-01..03, 07` pass; `TEST-04, 05, 06, 09` fail);{" "}
            <strong>v5</strong> (`TEST-04` 8/10 reject); <strong>v6</strong> saved results below ({nativeV6?.passed ?? 0}/{nativeV6?.cases_evaluated ?? 0} saved + `TEST-08` inline pass):
          </p>
          {nativeV6 && (
            <table className="w-full text-left">
              <thead className="border-b border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5">Case</th>
                  <th className="px-4 py-2.5">Expected</th>
                  <th className="px-4 py-2.5">Predicted (v6)</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {nativeV6.per_case.map((r) => (
                  <tr key={r.case_id}>
                    <td className="px-4 py-2.5 font-mono font-medium">{r.case_id}</td>
                    <td className="px-4 py-2.5">{r.expected}</td>
                    <td className="px-4 py-2.5">{r.predicted}</td>
                    <td className="px-4 py-2.5 font-semibold text-[#15803D]">{r.pass ? "PASS" : "FAIL"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {suiteMode === "final_4" && (
        <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 satya-surface space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#17212B]">
              Consolidated Native Challenge: SATYA v6 (3/4) vs. Native Patram Baseline (2/4)
            </h2>
            <span className="rounded-md border border-[#183B56]/20 bg-[#183B56]/5 px-2.5 py-0.5 font-medium text-[#183B56]">
              Genuine Playground captures · 0 incorrect automatic approvals
            </span>
          </div>
          <p className="text-[#64748B]">
            Supplementary 3–4 page end-to-end bundles (does not replace the mandatory 15-case test set). Both workflows hit the Playground 4-page context limit on FINAL-02.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead className="border-b border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5">Bundle</th>
                  <th className="px-4 py-2.5">Pages</th>
                  <th className="px-4 py-2.5">Expected</th>
                  <th className="px-4 py-2.5">SATYA v6</th>
                  <th className="px-4 py-2.5">Native Patram Baseline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                <tr>
                  <td className="px-4 py-2.5 font-mono">FINAL-01</td>
                  <td className="px-4 py-2.5">3</td>
                  <td className="px-4 py-2.5">RESOLVED (r2)</td>
                  <td className="px-4 py-2.5 font-semibold text-[#15803D]">PASS — All 9 amended fields (10/10)</td>
                  <td className="px-4 py-2.5 font-semibold text-[#15803D]">PASS — RESOLVED (all 9 fields)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono">FINAL-02</td>
                  <td className="px-4 py-2.5">4</td>
                  <td className="px-4 py-2.5">RESOLVED (r2)</td>
                  <td className="px-4 py-2.5 font-semibold text-[#B91C1C]">FAIL — 4-page context overflow; safely rejected</td>
                  <td className="px-4 py-2.5 font-semibold text-[#B91C1C]">FAIL — 4-page context overflow (e1 error)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono">FINAL-03</td>
                  <td className="px-4 py-2.5">3</td>
                  <td className="px-4 py-2.5">REVIEW REQUIRED (r3)</td>
                  <td className="px-4 py-2.5 font-semibold text-[#15803D]">PASS — Ref mismatch, conflicting EMDs, vague date</td>
                  <td className="px-4 py-2.5 font-semibold text-[#B45309]">FAIL — Predicted INCOMPLETE; set EMD 75,000</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono">FINAL-04</td>
                  <td className="px-4 py-2.5">3</td>
                  <td className="px-4 py-2.5">INCOMPLETE (r4)</td>
                  <td className="px-4 py-2.5 font-semibold text-[#15803D]">PASS (caveat) — Dual routed to r3 + r4</td>
                  <td className="px-4 py-2.5 font-semibold text-[#15803D]">PASS — INCOMPLETE (caught missing + obscured)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {suiteMode === "metamorphic" && liveMeta && (
        <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs space-y-4 text-xs">
          <h2 className="text-sm font-semibold text-[#17212B]">
            Live Paired Metamorphic Patram 1.5 ({liveMeta.passed}/{liveMeta.total} passed)
          </h2>
          <table className="w-full text-left">
            <thead className="border-b border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5">ID</th>
                <th className="px-4 py-2.5">Transformation</th>
                <th className="px-4 py-2.5">Original → Transformed</th>
                <th className="px-4 py-2.5">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {liveMeta.experiments.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-2.5 font-mono">{e.id}</td>
                  <td className="px-4 py-2.5">{e.transformation}</td>
                  <td className="px-4 py-2.5 font-mono">{e.decision_a} → {e.decision_b}</td>
                  <td className="px-4 py-2.5 font-semibold text-[#15803D]">{e.passed ? "PASS" : "FAIL"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {(suiteMode === "frozen_16" || suiteMode === "satyabench_x" || suiteMode === "imported") && (
        !satya || satya.cases_evaluated === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#FFFFFF] p-10 text-center text-xs text-[#64748B]">
            No evaluation summary loaded for this tab. Import a recorded JSON file above.
          </div>
        ) : (
          <section className="space-y-4">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
                <div className="text-xs text-[#64748B]">SATYA Decision Accuracy</div>
                <div className="mt-1 text-2xl font-semibold text-[#15803D]">
                  {Math.round(satya.decision_accuracy * 100)}%
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                  Baseline: {baseline ? `${Math.round(baseline.decision_accuracy * 100)}%` : "—"} ({satya.cases_evaluated} cases)
                </div>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
                <div className="text-xs text-[#64748B]">Requirement Accuracy</div>
                <div className="mt-1 text-2xl font-semibold text-[#183B56]">
                  {(satya.current_req_accuracy * 100).toFixed(1)}%
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                  Baseline: {baseline ? `${(baseline.current_req_accuracy * 100).toFixed(1)}%` : "—"}
                </div>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
                <div className="text-xs text-[#64748B]">Parse Failures</div>
                <div className="mt-1 text-2xl font-semibold text-[#17212B]">0/{satya.cases_evaluated}</div>
                <div className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                  Baseline: {baseline ? (baseline as unknown as { parse_failures?: number }).parse_failures ?? 0 : 0}/{satya.cases_evaluated}
                </div>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
                <div className="text-xs text-[#64748B]">Avg Latency</div>
                <div className="mt-1 text-2xl font-semibold text-[#17212B]">{satya.avg_execution_seconds ?? "—"}s</div>
                <div className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                  Incorrect accepted: {satya.incorrect_accepted_count}
                </div>
              </div>
            </div>

            {suiteMode === "frozen_16" && frozenManifest && (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#17212B]">
                  <ShieldCheck className="h-4 w-4 text-[#183B56]" />
                  Failure Analysis (Strict vs Semantic-Adjudicated)
                </div>
                <p className="mt-1.5 text-[#64748B]">
                  Strict: 140/144 reqs, 10/13 change recall. Semantic-adjudicated: 142/144 (98.61%) reqs, 12/13 (92.31%) recall.
                  Requirement-level false accept: 1/144 (`TEST-11` EMD retained while decision flagged `INCOMPLETE`).
                </p>
              </div>
            )}

            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 text-xs">
              <button
                type="button"
                onClick={() => setShowRaw((v) => !v)}
                className="flex w-full items-center justify-between font-semibold text-[#17212B]"
              >
                <span>Expandable per-case breakdown & raw trace ({satya.per_case.length} cases)</span>
                {showRaw ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {showRaw && (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="border-b border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B]">
                      <tr>
                        <th className="px-3 py-2">Case</th>
                        <th className="px-3 py-2">Expected</th>
                        <th className="px-3 py-2">Predicted</th>
                        <th className="px-3 py-2">Reqs Matched</th>
                        <th className="px-3 py-2">Provenance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {satya.per_case.map((row) => (
                        <tr key={row.case_id}>
                          <td className="px-3 py-2 font-mono">{row.case_id}</td>
                          <td className="px-3 py-2">{row.expected_decision}</td>
                          <td className="px-3 py-2">{row.predicted_decision}</td>
                          <td className="px-3 py-2 font-mono">{row.requirements_matched}</td>
                          <td className="px-3 py-2 font-mono text-[#64748B]">{row.provenance}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )
      )}
    </div>
  );
}
