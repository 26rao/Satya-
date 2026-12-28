import React, { useEffect, useState } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, FileText, Filter } from "lucide-react";
import type { CategoryType, ChangeRecord, GroundTruthCase, ImportedRunResult } from "../types/satya";
import { FIELD_CATEGORY, FIELD_LABELS } from "../utils/satyaData";
import { DecisionBadge, ProvenanceBadge } from "./StatusBadge";
import { TenderTimeMachine } from "./TenderTimeMachine";

interface Props {
  activeCase: GroundTruthCase;
  importedRun?: ImportedRunResult | null;
  activePage: number;
  onPageChange: (page: number) => void;
  selectedField: string | null;
  onSelectField: (field: string | null) => void;
}

const FILTERS: Array<{ id: "all" | CategoryType; label: string }> = [
  { id: "all", label: "All" },
  { id: "deadline", label: "Deadlines" },
  { id: "financial", label: "Financial" },
  { id: "eligibility", label: "Eligibility" },
  { id: "documentation", label: "Documents" },
  { id: "submission", label: "Submission" },
];

export function InvestigationScreen({
  activeCase,
  importedRun,
  activePage,
  onPageChange,
  selectedField,
  onSelectField,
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
  const allFields = Object.keys(activeCase.original_requirements).filter((fname) => {
    if (filter === "all") return true;
    const cat = changeByField.get(fname)?.category ?? FIELD_CATEGORY[fname];
    return cat === filter;
  });

  // Prevent stale selectedField when switching category filters
  useEffect(() => {
    if (selectedField && !allFields.includes(selectedField)) {
      onSelectField(allFields[0] ?? null);
    }
  }, [filter, allFields, selectedField, onSelectField]);

  const effectiveField =
    selectedField && allFields.includes(selectedField)
      ? selectedField
      : changes.find((c) => allFields.includes(c.field_name))?.field_name ?? allFields[0] ?? null;

  const filteredChanges = changes.filter((c) => allFields.includes(c.field_name));
  const pdfUrl = activeCase.bundle_pdf.startsWith("blob:")
    ? `${activeCase.bundle_pdf}#page=${activePage}`
    : `/${activeCase.bundle_pdf}#page=${activePage}`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Large Readable PDF Viewer */}
      <section className="flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] satya-surface lg:col-span-6">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#183B56]" />
            <h2 className="text-sm font-semibold text-[#17212B]">Source Tender & Corrigenda</h2>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, activePage - 1))}
              disabled={activePage <= 1}
              className="rounded border border-[#E2E8F0] p-1 text-[#17212B] hover:bg-[#FAFAF9] disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[#64748B]">
              Page {activePage}/{activeCase.total_pages}
            </span>
            <button
              type="button"
              onClick={() => onPageChange(Math.min(activeCase.total_pages, activePage + 1))}
              disabled={activePage >= activeCase.total_pages}
              className="rounded border border-[#E2E8F0] p-1 text-[#17212B] hover:bg-[#FAFAF9] disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[#E2E8F0] bg-[#FAFAF9] px-4 py-2">
          {activeCase.documents.map((docName, idx) => (
            <button
              key={docName}
              type="button"
              onClick={() => onPageChange(idx + 1)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                activePage === idx + 1
                  ? "bg-[#183B56] text-white"
                  : "border border-[#E2E8F0] bg-[#FFFFFF] text-[#64748B] hover:text-[#17212B]"
              }`}
            >
              P{idx + 1}: {docName.replace(/^\d+_/, "").replace(".pdf", "")}
            </button>
          ))}
        </div>

        <div className="h-[620px] w-full bg-[#1E293B] p-3">
          <iframe
            key={pdfUrl}
            src={pdfUrl}
            title={`${activeCase.case_id} PDF`}
            className="h-full w-full rounded-lg border border-[#334155] bg-white shadow-md"
          />
        </div>
      </section>

      {/* Right: Clause Comparison, Revision History & Warnings */}
      <section className="flex flex-col gap-4 lg:col-span-6">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 satya-surface space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#17212B]">Clause & Evidence Review</h2>
              <p className="font-mono text-xs text-[#64748B]">{activeCase.tender_reference}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <DecisionBadge decision={decision} />
              <ProvenanceBadge provenance={provenance} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-[#E2E8F0] pt-3">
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

          {conflicts.length > 0 && (
            <div className="rounded-lg border border-[#B45309]/25 bg-[#B45309]/5 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#B45309]">
                <AlertCircle className="h-4 w-4" />
                Unresolved Conflicts ({conflicts.length})
              </div>
              <ul className="mt-1.5 space-y-1 text-[#17212B]">
                {conflicts.map((c, i) => (
                  <li key={i}>
                    <span className="font-medium">{FIELD_LABELS[c.field_name] ?? c.field_name}:</span>{" "}
                    {c.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {missing.length > 0 && (
            <div className="rounded-lg border border-[#B91C1C]/25 bg-[#B91C1C]/5 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#B91C1C]">
                <AlertCircle className="h-4 w-4" />
                Missing Information ({missing.length})
              </div>
              <ul className="mt-1.5 space-y-1 text-[#17212B]">
                {missing.map((m, i) => (
                  <li key={i}>
                    <span className="font-medium">{FIELD_LABELS[m.field_name] ?? m.field_name}:</span>{" "}
                    {m.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {filteredChanges.length === 0 && filter !== "all" ? (
            <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#FAFAF9] p-4 text-xs text-[#64748B]">
              No amendments were found in the <strong className="text-[#17212B]">{filter}</strong>{" "}
              category. Original requirements remain unchanged.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {allFields.map((fname) => {
                const isAmended = changeByField.has(fname);
                const active = effectiveField === fname;
                return (
                  <button
                    key={fname}
                    type="button"
                    onClick={() => {
                      onSelectField(fname);
                      const ch = changeByField.get(fname);
                      onPageChange(ch?.amendment_page ?? 1);
                    }}
                    className={`rounded-md border px-2.5 py-1 text-xs transition ${
                      active
                        ? "border-[#183B56] bg-[#183B56] text-white"
                        : isAmended
                          ? "border-[#15803D]/30 bg-[#15803D]/5 text-[#15803D] hover:bg-[#15803D]/10"
                          : "border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B] hover:text-[#17212B]"
                    }`}
                  >
                    {FIELD_LABELS[fname] ?? fname}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {effectiveField && (
          <TenderTimeMachine
            fieldName={effectiveField}
            originalValue={activeCase.original_requirements[effectiveField] ?? null}
            currentValue={currentReqs[effectiveField] ?? null}
            changes={changes}
            conflicts={conflicts}
            onNavigatePage={onPageChange}
          />
        )}
      </section>
    </div>
  );
}
