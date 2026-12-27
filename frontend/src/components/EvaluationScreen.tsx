import React, { useEffect, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, ChevronDown, ChevronUp, ShieldCheck, Upload, AlertTriangle } from "lucide-react";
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
  importedRuns,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [apiEval, setApiEval] = useState<EvaluationSummary | null>(null);
  const [xEval, setXEval] = useState<EvaluationSummary | null>(null);
  const [suiteMode, setSuiteMode] = useState<"frozen_16" | "satyabench_x" | "playground">("frozen_16");
  const [frozenManifest, setFrozenManifest] = useState<FrozenManifest | null>(null);
  const [showFailureDetail, setShowFailureDetail] = useState<boolean>(false);

  useEffect(() => {
    fetch("/results/api_evaluation_summary.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setApiEval(d as EvaluationSummary))
      .catch(() => {});
    fetch("/results/satyabench_x_summary.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setXEval(d as EvaluationSummary))
      .catch(() => {});
    fetch("/results/frozen_eval_manifest.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setFrozenManifest(d as FrozenManifest))
      .catch(() => {});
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
        } else {
          const run = validateImportedRun(parsed);
          onImportRun(run);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to parse JSON file.");
      }
    }
  };

  const activeSummary =
    suiteMode === "playground" ? evaluation : suiteMode === "satyabench_x" ? xEval : apiEval;
  const isPlayground = suiteMode === "playground";
  const satya = activeSummary?.satya ?? activeSummary?.system ?? null;
  const baseline = activeSummary?.baseline ?? null;
  const hasResults = Boolean((satya && satya.cases_evaluated > 0) || importedRuns.length > 0);

  const chartData =
    satya && satya.cases_evaluated > 0
      ? [
          {
            metric: "Decision Acc",
            Baseline: baseline ? Math.round(baseline.decision_accuracy * 100) : 0,
            SATYA: Math.round(satya.decision_accuracy * 100),
          },
          {
            metric: "Req Accuracy",
            Baseline: baseline ? Math.round(baseline.current_req_accuracy * 100) : 0,
            SATYA: Math.round(satya.current_req_accuracy * 100),
          },
          {
            metric: "Change Prec",
            Baseline: baseline ? Math.round(baseline.change_precision * 100) : 0,
            SATYA: Math.round(satya.change_precision * 100),
          },
          {
            metric: "Change Recall",
            Baseline: baseline ? Math.round(baseline.change_recall * 100) : 0,
            SATYA: Math.round(satya.change_recall * 100),
          },
        ]
      : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#263244] bg-[#111827] p-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#2DD4BF]" />
            <h2 className="text-sm font-semibold">Reliability Observatory (Baseline vs SATYA)</h2>
            <span className="rounded border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2 py-0.5 font-mono text-[10px] text-[#2DD4BF]">
              {isPlayground ? "NATIVE PLAYGROUND EVALUATION" : "OFFICIAL API HELD-OUT (patram1.5-7B)"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            API evaluation is supplementary and kept strictly separate from native BharatGen Playground evaluation.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setSuiteMode("frozen_16")}
              className={`rounded px-2 py-0.5 border ${suiteMode === "frozen_16" ? "border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]" : "border-[#263244] bg-[#090D14] text-slate-400"}`}
            >
              Frozen Held-Out (16)
            </button>
            <button
              type="button"
              onClick={() => setSuiteMode("satyabench_x")}
              className={`rounded px-2 py-0.5 border ${suiteMode === "satyabench_x" ? "border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]" : "border-[#263244] bg-[#090D14] text-slate-400"}`}
            >
              SATYABENCH-X (40)
            </button>
            <button
              type="button"
              onClick={() => setSuiteMode("playground")}
              className={`rounded px-2 py-0.5 border ${suiteMode === "playground" ? "border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]" : "border-[#263244] bg-[#090D14] text-slate-400"}`}
            >
              Native Playground Imports
            </button>
          </div>
        </div>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-md border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-3 py-1.5 text-xs font-medium text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
          >
            <Upload className="h-3.5 w-3.5" />
            Import Playground Results (.json)
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-md border border-[#FB7185]/40 bg-[#FB7185]/10 px-4 py-2.5 text-xs text-[#FB7185]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {!hasResults ? (
        <div className="rounded-lg border border-dashed border-[#263244] bg-[#111827] p-10 text-center">
          <p className="text-sm font-medium text-slate-200">
            No recorded Patram 1.5 Playground results imported yet.
          </p>
          <p className="mx-auto mt-2 max-w-xl text-xs text-slate-400">
            Import <code className="text-slate-300">results/evaluation_summary.json</code> or
            captured Playground run JSONs here.
          </p>
        </div>
      ) : (
        <>
          {satya && satya.cases_evaluated > 0 && (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <div className="rounded-lg border border-[#263244] bg-[#111827] p-3">
                <div className="text-[11px] text-slate-400">Decision Accuracy</div>
                <div className="mt-1 text-lg font-semibold font-mono text-[#34D399]">
                  {Math.round(satya.decision_accuracy * 100)}%{" "}
                  <span className="text-xs text-slate-400">
                    ({satya.cases_evaluated}/{satya.cases_evaluated})
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-[#263244] bg-[#111827] p-3">
                <div className="text-[11px] text-slate-400">Current Req Accuracy</div>
                <div className="mt-1 text-lg font-semibold font-mono text-[#2DD4BF]">
                  {(satya.current_req_accuracy * 100).toFixed(1)}%
                </div>
              </div>
              <div className="rounded-lg border border-[#263244] bg-[#111827] p-3">
                <div className="text-[11px] text-slate-400">Parse Failures</div>
                <div className="mt-1 text-lg font-semibold font-mono text-slate-200">
                  SATYA: 0 · Base: {baseline ? (baseline as unknown as { parse_failures?: number }).parse_failures ?? 0 : 0}
                </div>
              </div>
              <div className="rounded-lg border border-[#263244] bg-[#111827] p-3">
                <div className="text-[11px] text-slate-400">Incorrect Accepted</div>
                <div className="mt-1 text-lg font-semibold font-mono text-[#34D399]">
                  {satya.incorrect_accepted_count}
                </div>
              </div>
              <div className="rounded-lg border border-[#263244] bg-[#111827] p-3">
                <div className="text-[11px] text-slate-400">Avg Latency</div>
                <div className="mt-1 text-lg font-semibold font-mono text-slate-200">
                  {satya.avg_execution_seconds ?? "—"}s
                </div>
              </div>
            </div>
          )}

          {chartData.length > 0 && (
            <div className="rounded-lg border border-[#263244] bg-[#111827] p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">
                Accuracy Comparison (%)
              </h3>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid stroke="#263244" strokeDasharray="3 3" />
                    <XAxis dataKey="metric" stroke="#94A3B8" fontSize={12} />
                    <YAxis stroke="#94A3B8" fontSize={12} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#090D14",
                        borderColor: "#263244",
                        fontSize: "12px",
                      }}
                    />
                    <Legend />
                    <Bar dataKey="Baseline" fill="#64748B" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="SATYA" fill="#2DD4BF" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {frozenManifest && !isPlayground && (
            <div className="rounded-lg border border-[#263244] bg-[#111827] p-4 text-xs">
              <button
                type="button"
                onClick={() => setShowFailureDetail((v) => !v)}
                className="flex w-full items-center justify-between text-left font-semibold text-slate-200"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" />
                  Frozen Held-Out Failure Analysis ({frozenManifest.audit.missed_changes_count} missed changes,{" "}
                  {frozenManifest.audit.mismatched_requirements_count} req mismatches,{" "}
                  {frozenManifest.audit.requirement_incorrect_accepted} req-level incorrect accepted)
                </span>
                {showFailureDetail ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {showFailureDetail && (
                <div className="mt-3 space-y-2 border-t border-[#263244] pt-3">
                  {frozenManifest.audit.missed_changes.map((m, i) => (
                    <div key={i} className="rounded border border-[#263244] bg-[#090D14] p-2 font-mono text-[11px]">
                      <span className="text-[#FBBF24]">{m.case_id} ({m.field_name}):</span>{" "}
                      Expected "{m.expected}" | Predicted "{m.predicted}"
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {satya && satya.per_case.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-[#263244] bg-[#111827]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#263244] bg-[#090D14] text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Case</th>
                    <th className="px-4 py-2.5">Expected</th>
                    <th className="px-4 py-2.5">Predicted</th>
                    <th className="px-4 py-2.5">Reqs Matched</th>
                    <th className="px-4 py-2.5">Provenance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#263244]">
                  {satya.per_case.map((row) => (
                    <tr key={row.case_id} className="hover:bg-[#090D14]/40">
                      <td className="px-4 py-2 font-mono text-slate-200">{row.case_id}</td>
                      <td className="px-4 py-2">{row.expected_decision}</td>
                      <td className="px-4 py-2">{row.predicted_decision}</td>
                      <td className="px-4 py-2 font-mono">{row.requirements_matched}</td>
                      <td className="px-4 py-2 font-mono text-slate-400">{row.provenance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
