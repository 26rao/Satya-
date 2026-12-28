import React, { useState } from "react";
import { ArrowRight, FileSearch, Filter } from "lucide-react";
import type { CategoryType, ChangeRecord, GroundTruthCase, ImportedRunResult } from "../types/satya";
import { deriveImpactText, FIELD_CATEGORY, FIELD_LABELS } from "../utils/satyaData";
import { DecisionBadge, ProvenanceBadge } from "./StatusBadge";

interface Props {
  activeCase: GroundTruthCase;
  importedRun?: ImportedRunResult | null;
  onInspectEvidence: (field: string | null, page: number) => void;
  onRunLiveAudit?: () => void;
  apiOnline?: boolean;
  apiBusy?: boolean;
}

const FILTERS: Array<{ id: "all" | CategoryType; label: string }> = [
  { id: "all", label: "All" },
  { id: "deadline", label: "Deadlines" },
  { id: "financial", label: "Financial" },
  { id: "eligibility", label: "Eligibility" },
  { id: "documentation", label: "Documentation" },
  { id: "submission", label: "Submission" },
];

export function TenderSummaryScreen({
  activeCase,
  importedRun,
  onInspectEvidence,
  onRunLiveAudit,
  apiOnline,
  apiBusy,
}: Props) {
  const [filter, setFilter] = useState<"all" | CategoryType>("all");

  const changes: ChangeRecord[] = importedRun
    ? importedRun.confirmed_amendments
    : activeCase.expected_changes;
  const conflicts = importedRun ? importedRun.unresolved_conflicts : activeCase.expected_conflicts;
  const missing = importedRun ? importedRun.missing_information : activeCase.expected_missing;
  const currentReqs = importedRun
    ? importedRun.current_requirements
    : activeCase.expected_current_requirements;
  const decision = importedRun ? importedRun.overall_decision : activeCase.expected_decision;
  const provenance = importedRun ? importedRun.provenance : "synthetic_benchmark_reference";

  const changeByField = new Map(changes.map((c) => [c.field_name, c]));
  const fields = Object.keys(activeCase.original_requirements).filter((fname) => {
    if (filter === "all") return true;
    const cat = changeByField.get(fname)?.category ?? FIELD_CATEGORY[fname];
    return cat === filter;
  });

  const unresolvedCount = conflicts.length + missing.length;
  const actionCount = changes.length + unresolvedCount;

  const plainSummary =
    unresolvedCount > 0
      ? `This tender has ${unresolvedCount} unresolved issue(s) that require clarification before submitting a bid.`
      : changes.length > 0
        ? `${changes.length} requirement(s) were updated by corrigenda across ${activeCase.documents.length} document(s). Unchanged terms remain in force.`
        : `No amendments were found across ${activeCase.documents.length} document(s). All original requirements remain in force.`;

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <DecisionBadge decision={decision} />
              <ProvenanceBadge provenance={provenance} />
            </div>
            <h1 className="text-xl font-semibold text-[#17212B]">{activeCase.title}</h1>
            <p className="text-xs text-[#64748B]">
              Reference: <span className="font-mono text-[#17212B]">{activeCase.tender_reference}</span>{" "}
              · {activeCase.documents.length} document(s) analysed ({activeCase.total_pages} pages)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {apiOnline && onRunLiveAudit && (
              <button
                type="button"
                onClick={onRunLiveAudit}
                disabled={apiBusy}
                className="rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] px-3 py-2 text-xs font-medium text-[#17212B] hover:border-[#183B56] disabled:opacity-50"
              >
                {apiBusy ? "Running Patram 1.5..." : "Run live Patram 1.5 audit"}
              </button>
            )}
            <button
              type="button"
              onClick={() => onInspectEvidence(changes[0]?.field_name ?? null, changes[0]?.amendment_page ?? 1)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#183B56] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#122D42]"
            >
              <FileSearch className="h-3.5 w-3.5" />
              Inspect supporting evidence
            </button>
          </div>
        </div>

        <p className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] px-4 py-3 text-sm text-[#17212B]">
          {plainSummary}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-4 border-t border-[#E2E8F0] pt-4 text-xs">
          <div>
            <span className="text-[#64748B]">Confirmed changes</span>
            <div className="mt-0.5 text-lg font-semibold text-[#17212B]">{changes.length}</div>
          </div>
          <div>
            <span className="text-[#64748B]">Unresolved issues</span>
            <div className="mt-0.5 text-lg font-semibold text-[#B45309]">{unresolvedCount}</div>
          </div>
          <div>
            <span className="text-[#64748B]">Required actions</span>
            <div className="mt-0.5 text-lg font-semibold text-[#183B56]">{actionCount}</div>
          </div>
        </div>
      </section>

      {/* Before vs After Table */}
      <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-6 py-4">
          <h2 className="text-sm font-semibold text-[#17212B]">Before vs. current requirements</h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <Filter className="mr-1 h-3.5 w-3.5 text-[#64748B]" />
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  filter === f.id
                    ? "bg-[#183B56] text-white"
                    : "border border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B] hover:text-[#17212B]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B]">
              <tr>
                <th className="px-6 py-3 font-medium">Requirement</th>
                <th className="px-4 py-3 font-medium">Previous value</th>
                <th className="px-4 py-3 font-medium">Current value</th>
                <th className="px-4 py-3 font-medium">Impact</th>
                <th className="px-6 py-3 font-medium">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {fields.map((fname) => {
                const orig = activeCase.original_requirements[fname];
                const curr = currentReqs[fname];
                const chg = changeByField.get(fname);
                const hasConflict = conflicts.some((c) => c.field_name === fname);
                const isMissing = missing.some((m) => m.field_name === fname) || curr === null;
                const impactInfo = chg ? deriveImpactText(chg) : null;

                return (
                  <tr key={fname} className="hover:bg-[#FAFAF9]">
                    <td className="px-6 py-3.5 font-medium text-[#17212B]">
                      {FIELD_LABELS[fname] ?? fname}
                    </td>
                    <td className="px-4 py-3.5 text-[#64748B]">
                      {orig ?? "Not specified"}
                    </td>
                    <td className="px-4 py-3.5">
                      {hasConflict ? (
                        <span className="font-medium text-[#B45309]">Conflicting / needs review</span>
                      ) : isMissing ? (
                        <span className="font-medium text-[#B91C1C]">Missing / unresolved</span>
                      ) : chg ? (
                        <span className="font-medium text-[#15803D]">{curr}</span>
                      ) : (
                        <span className="text-[#17212B]">{curr}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-[#64748B]">
                      {hasConflict
                        ? "Escalate for clarification"
                        : isMissing
                          ? "Obtain missing document"
                          : impactInfo
                            ? impactInfo.action
                            : "No change required"}
                    </td>
                    <td className="px-6 py-3.5">
                      <button
                        type="button"
                        onClick={() => onInspectEvidence(fname, chg?.amendment_page ?? 1)}
                        className="inline-flex items-center gap-1 font-medium text-[#183B56] hover:underline"
                      >
                        {chg ? `Page ${chg.amendment_page ?? "?"}` : "Page 1"}
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
