import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  FileSearch,
  Filter,
  IndianRupee,
} from "lucide-react";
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

const MONTHS: Record<string, number> = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2,
  april: 3, apr: 3, may: 4, june: 5, jun: 5, july: 6, jul: 6,
  august: 7, aug: 7, september: 8, sep: 8, sept: 8, october: 9, oct: 9,
  november: 10, nov: 10, december: 11, dec: 11,
};

function parseTenderDate(raw: string | null | undefined): Date | null {
  if (!raw) return null;
  const text = raw.trim();
  const dmy = text.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmy) return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
  const named = text.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (named) {
    const m = MONTHS[named[2].toLowerCase()];
    if (m !== undefined) return new Date(Number(named[3]), m, Number(named[1]));
  }
  return null;
}

function parseInrAmount(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const m = raw.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d+)?)/i);
  if (!m) return null;
  const num = Number(m[1].replace(/,/g, ""));
  if (Number.isNaN(num)) return null;
  if (/crore/i.test(raw)) return num * 10_000_000;
  if (/lakh/i.test(raw)) return num * 100_000;
  return num;
}

export function TenderSummaryScreen({
  activeCase,
  importedRun,
  onInspectEvidence,
  onRunLiveAudit,
  apiOnline,
  apiBusy,
}: Props) {
  const [filter, setFilter] = useState<"all" | CategoryType>("all");
  const [showUnchanged, setShowUnchanged] = useState<boolean>(false);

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
  const allFilteredFields = Object.keys(activeCase.original_requirements).filter((fname) => {
    if (filter === "all") return true;
    const cat = changeByField.get(fname)?.category ?? FIELD_CATEGORY[fname];
    return cat === filter;
  });

  const isChangedOrFlagged = (fname: string) =>
    changeByField.has(fname) ||
    conflicts.some((c) => c.field_name === fname) ||
    missing.some((m) => m.field_name === fname) ||
    currentReqs[fname] === null;

  const primaryFields = allFilteredFields.filter(isChangedOrFlagged);
  const unchangedFields = allFilteredFields.filter((f) => !isChangedOrFlagged(f));

  const unresolvedCount = conflicts.length + missing.length;
  const actionCount = changes.length + unresolvedCount;

  // Deterministic cross-field schedule consistency check
  const subDate = parseTenderDate(currentReqs.submission_deadline);
  const openDate = parseTenderDate(currentReqs.bid_opening_date);
  const scheduleInconsistency =
    subDate && openDate && subDate.getTime() > openDate.getTime()
      ? `Effective submission deadline (${currentReqs.submission_deadline}) falls after the technical bid opening date (${currentReqs.bid_opening_date}). Verify with the procuring entity before relying on the opening schedule.`
      : null;

  // Prominent financial & deadline deltas
  const origEmd = parseInrAmount(activeCase.original_requirements.emd_amount);
  const currEmd = parseInrAmount(currentReqs.emd_amount);
  const emdDelta = origEmd !== null && currEmd !== null ? currEmd - origEmd : null;

  const origSub = parseTenderDate(activeCase.original_requirements.submission_deadline);
  const deadlineDaysDelta =
    origSub && subDate ? Math.round((subDate.getTime() - origSub.getTime()) / 86_400_000) : null;

  const plainSummary =
    unresolvedCount > 0
      ? `This tender has ${unresolvedCount} unresolved issue(s) that require clarification before submitting a bid.`
      : changes.length > 0
        ? `${changes.length} requirement(s) were updated by corrigenda across ${activeCase.documents.length} document(s). Unchanged terms remain in force.`
        : `No amendments were found across ${activeCase.documents.length} document(s). All original requirements remain in force.`;

  const renderRow = (fname: string) => {
    const orig = activeCase.original_requirements[fname];
    const curr = currentReqs[fname];
    const chg = changeByField.get(fname);
    const hasConflict = conflicts.some((c) => c.field_name === fname);
    const isMissing = missing.some((m) => m.field_name === fname) || curr === null;
    const impactInfo = chg ? deriveImpactText(chg) : null;

    const rowBg = hasConflict || isMissing
      ? "bg-[#B45309]/[0.04] hover:bg-[#B45309]/[0.07]"
      : chg
        ? "bg-[#15803D]/[0.03] hover:bg-[#15803D]/[0.06]"
        : "hover:bg-[#FAFAF9]";

    return (
      <tr key={fname} className={rowBg}>
        <td className="px-6 py-3.5 align-top font-medium text-[#17212B]">
          {FIELD_LABELS[fname] ?? fname}
        </td>
        <td className="px-4 py-3.5 align-top text-[#64748B]">
          {chg && orig ? (
            <span className="line-through">{orig}</span>
          ) : (
            <span>{orig ?? "Not specified"}</span>
          )}
        </td>
        <td className="px-4 py-3.5 align-top">
          {hasConflict ? (
            <span className="font-medium text-[#B45309]">Conflicting / needs review</span>
          ) : isMissing ? (
            <span className="font-medium text-[#B91C1C]">Missing / unresolved</span>
          ) : chg ? (
            <span className="font-semibold text-[#15803D]">{curr}</span>
          ) : (
            <span className="text-[#17212B]">{curr}</span>
          )}
        </td>
        <td className="px-4 py-3.5 align-top text-[#64748B]">
          {hasConflict
            ? "Escalate for clarification"
            : isMissing
              ? "Obtain missing document"
              : impactInfo
                ? impactInfo.action
                : "No change required"}
        </td>
        <td className="px-6 py-3.5 align-top whitespace-nowrap">
          <button
            type="button"
            onClick={() => onInspectEvidence(fname, chg?.amendment_page ?? 1)}
            className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-[#183B56] hover:underline"
          >
            {chg ? `Page ${chg.amendment_page ?? "?"}` : "Page 1"}
            <ArrowRight className="h-3 w-3 shrink-0" />
          </button>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      {/* Unresolved Issues & Schedule Consistency Warnings First */}
      {(unresolvedCount > 0 || scheduleInconsistency) && (
        <section className="space-y-3">
          {unresolvedCount > 0 && (
            <div className="rounded-xl border border-[#B45309]/30 bg-[#B45309]/[0.06] px-5 py-4">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                <div className="space-y-1 text-xs">
                  <div className="font-semibold text-[#B45309]">
                    {unresolvedCount} Unresolved Issue(s) — Escalated for Human Review
                  </div>
                  <ul className="space-y-1 text-[#17212B]">
                    {[...conflicts, ...missing].map((item, i) => (
                      <li key={i}>
                        <span className="font-medium">{FIELD_LABELS[item.field_name] ?? item.field_name}:</span>{" "}
                        {item.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {scheduleInconsistency && (
            <div className="rounded-xl border border-[#B45309]/30 bg-[#FFFFFF] px-5 py-4 satya-surface">
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                <div className="space-y-1 text-xs">
                  <div className="font-semibold text-[#B45309]">
                    Deterministic Schedule Consistency Warning
                  </div>
                  <p className="text-[#17212B]">{scheduleInconsistency}</p>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Header Summary Card */}
      <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 satya-surface">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <DecisionBadge decision={decision} />
              <ProvenanceBadge provenance={provenance} />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-[#17212B]">{activeCase.title}</h1>
            <p className="text-xs text-[#64748B] tabular-nums">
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
                className="rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] px-3.5 py-2 text-xs font-medium text-[#17212B] transition hover:border-[#183B56] disabled:opacity-50"
              >
                {apiBusy ? "Running Patram 1.5..." : "Run live Patram 1.5 audit"}
              </button>
            )}
            <button
              type="button"
              onClick={() => onInspectEvidence(changes[0]?.field_name ?? null, changes[0]?.amendment_page ?? 1)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#183B56] px-4 py-2 text-xs font-medium text-white shadow-2xs transition hover:bg-[#122D42]"
            >
              <FileSearch className="h-3.5 w-3.5" />
              Inspect supporting evidence
            </button>
          </div>
        </div>

        <p className="mt-4 rounded-lg border-l-2 border-[#183B56] bg-[#FAFAF9] px-4 py-3 text-sm leading-relaxed text-[#17212B]">
          {plainSummary}
        </p>

        {/* Prominent Financial & Deadline Deltas + Key Counts */}
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#E2E8F0] pt-4 text-xs tabular-nums sm:grid-cols-4">
          <div>
            <span className="text-[#64748B]">Confirmed changes</span>
            <div className="mt-1 text-xl font-semibold tracking-tight text-[#17212B]">{changes.length}</div>
          </div>
          <div>
            <span className="text-[#64748B]">Unresolved issues</span>
            <div className="mt-1 text-xl font-semibold tracking-tight text-[#B45309]">{unresolvedCount}</div>
          </div>
          <div>
            <span className="flex items-center gap-1 text-[#64748B]">
              <IndianRupee className="h-3 w-3" /> EMD change
            </span>
            <div className={`mt-1 text-lg font-semibold tracking-tight ${emdDelta && emdDelta > 0 ? "text-[#183B56]" : emdDelta && emdDelta < 0 ? "text-[#15803D]" : "text-[#64748B]"}`}>
              {emdDelta === null ? "—" : emdDelta === 0 ? "No change" : `${emdDelta > 0 ? "+" : "-"}₹${Math.abs(emdDelta).toLocaleString("en-IN")}`}
            </div>
          </div>
          <div>
            <span className="flex items-center gap-1 text-[#64748B]">
              <Clock className="h-3 w-3" /> Deadline shift
            </span>
            <div className="mt-1 text-lg font-semibold tracking-tight text-[#183B56]">
              {deadlineDaysDelta === null
                ? "—"
                : deadlineDaysDelta === 0
                  ? "No change"
                  : `${deadlineDaysDelta > 0 ? "+" : ""}${deadlineDaysDelta} day(s)`}
            </div>
          </div>
        </div>
      </section>

      {/* Changed & Flagged Requirements Table (Default View) */}
      <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] satya-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#17212B]">
              Amended &amp; flagged requirements ({primaryFields.length})
            </h2>
            <span className="text-xs text-[#64748B] tabular-nums">
              · {actionCount} action(s)
            </span>
          </div>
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

        {primaryFields.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-[#64748B]">
            No amended or flagged requirements in this category. Expand unchanged requirements below to inspect baseline terms.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] table-fixed text-left text-xs">
              <thead className="border-b border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B]">
                <tr>
                  <th className="w-[20%] px-6 py-3 font-medium">Requirement</th>
                  <th className="w-[22%] px-4 py-3 font-medium">Previous value</th>
                  <th className="w-[24%] px-4 py-3 font-medium">Current value</th>
                  <th className="w-[22%] px-4 py-3 font-medium">Impact</th>
                  <th className="w-[12%] px-6 py-3 font-medium">Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">{primaryFields.map(renderRow)}</tbody>
            </table>
          </div>
        )}
      </section>

      {/* Collapsible Unchanged Requirements */}
      {unchangedFields.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#FFFFFF]">
          <button
            type="button"
            onClick={() => setShowUnchanged((v) => !v)}
            className="flex w-full items-center justify-between px-6 py-3.5 text-xs font-medium text-[#64748B] hover:text-[#17212B]"
          >
            <span>Unchanged requirements preserved ({unchangedFields.length})</span>
            {showUnchanged ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showUnchanged && (
            <div className="overflow-x-auto border-t border-[#E2E8F0]">
              <table className="w-full min-w-[680px] table-fixed text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B]">
                  <tr>
                    <th className="w-[20%] px-6 py-3 font-medium">Requirement</th>
                    <th className="w-[22%] px-4 py-3 font-medium">Previous value</th>
                    <th className="w-[24%] px-4 py-3 font-medium">Current value</th>
                    <th className="w-[22%] px-4 py-3 font-medium">Impact</th>
                    <th className="w-[12%] px-6 py-3 font-medium">Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">{unchangedFields.map(renderRow)}</tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
