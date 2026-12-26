import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Filter,
  Scale,
} from "lucide-react";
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
  { id: "deadline", label: "Deadline" },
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
  const conflicts = importedRun
    ? importedRun.unresolved_conflicts
    : activeCase.expected_conflicts;
  const missing = importedRun
    ? importedRun.missing_information
    : activeCase.expected_missing;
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

  const activeChange = selectedField ? changeByField.get(selectedField) : changes[0];
  const pdfUrl = `/${activeCase.bundle_pdf}#page=${activePage}`;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Document Viewer */}
      <section className="flex flex-col rounded-lg border border-[#263244] bg-[#111827] lg:col-span-4">
        <div className="flex items-center justify-between border-b border-[#263244] px-4 py-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#2DD4BF]" />
            <h2 className="text-sm font-semibold">Tender & Corrigenda</h2>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, activePage - 1))}
              disabled={activePage <= 1}
              className="rounded border border-[#263244] p-1 text-slate-300 hover:border-[#2DD4BF] disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-slate-300">
              Page {activePage}/{activeCase.total_pages}
            </span>
            <button
              type="button"
              onClick={() => onPageChange(Math.min(activeCase.total_pages, activePage + 1))}
              disabled={activePage >= activeCase.total_pages}
              className="rounded border border-[#263244] p-1 text-slate-300 hover:border-[#2DD4BF] disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[#263244] px-4 py-2">
          {activeCase.documents.map((docName, idx) => (
            <button
              key={docName}
              type="button"
              onClick={() => onPageChange(idx + 1)}
              className={`rounded px-2 py-1 text-[11px] font-mono transition ${
                activePage === idx + 1
                  ? "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/40"
                  : "bg-[#090D14] text-slate-400 border border-[#263244] hover:text-slate-200"
              }`}
            >
              P{idx + 1}: {docName.replace(/^\d+_/, "").replace(".pdf", "")}
            </button>
          ))}
        </div>

        <div className="h-[540px] w-full bg-[#090D14] p-2">
          <iframe
            key={pdfUrl}
            src={pdfUrl}
            title={`${activeCase.case_id} PDF`}
            className="h-full w-full rounded border border-[#263244]"
          />
        </div>
      </section>

      {/* Centre: Change Register */}
      <section className="flex flex-col rounded-lg border border-[#263244] bg-[#111827] lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#263244] px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">Change Register & Current Requirements</h2>
            <p className="text-xs text-slate-400 font-mono">{activeCase.tender_reference}</p>
          </div>
          <div className="flex items-center gap-2">
            <DecisionBadge decision={decision} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#263244] px-4 py-2.5">
          <Filter className="h-3.5 w-3.5 text-slate-400 mr-1" />
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                filter === f.id
                  ? "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/40"
                  : "bg-[#090D14] text-slate-400 border border-[#263244] hover:text-slate-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="divide-y divide-[#263244] overflow-y-auto max-h-[540px]">
          {allFields.map((fname) => {
            const orig = activeCase.original_requirements[fname];
            const curr = currentReqs[fname];
            const chg = changeByField.get(fname);
            const hasConflict = conflicts.some((c) => c.field_name === fname);
            const isMissing = missing.some((m) => m.field_name === fname) || curr === null;
            const isSelected = (selectedField ?? activeChange?.field_name) === fname;

            return (
              <button
                key={fname}
                type="button"
                onClick={() => {
                  onSelectField(fname);
                  if (chg?.amendment_page) onPageChange(chg.amendment_page);
                }}
                className={`w-full text-left px-4 py-3 transition hover:bg-[#090D14]/60 ${
                  isSelected ? "bg-[#2DD4BF]/5 border-l-2 border-l-[#2DD4BF]" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">
                    {FIELD_LABELS[fname] ?? fname}
                  </span>
                  {hasConflict ? (
                    <span className="rounded bg-[#FBBF24]/15 px-1.5 py-0.5 text-[10px] font-mono text-[#FBBF24]">
                      CONFLICT / REVIEW
                    </span>
                  ) : isMissing ? (
                    <span className="rounded bg-[#FB7185]/15 px-1.5 py-0.5 text-[10px] font-mono text-[#FB7185]">
                      MISSING / UNCLEAR
                    </span>
                  ) : chg ? (
                    <span className="rounded bg-[#2DD4BF]/15 px-1.5 py-0.5 text-[10px] font-mono text-[#2DD4BF]">
                      AMENDED (P{chg.amendment_page ?? "?"})
                    </span>
                  ) : (
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-400">
                      UNCHANGED
                    </span>
                  )}
                </div>

                {chg ? (
                  <div className="mt-2 grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                    <div className="rounded bg-[#090D14] px-2.5 py-1.5 text-slate-400 line-through decoration-slate-600">
                      {chg.previous_value ?? "Not specified"}
                    </div>
                    <ArrowRight className="hidden h-3.5 w-3.5 text-[#2DD4BF] sm:block" />
                    <div className="rounded border border-[#2DD4BF]/30 bg-[#2DD4BF]/5 px-2.5 py-1.5 text-[#F1F5F9]">
                      {chg.revised_value ?? "Not specified"}
                    </div>
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-slate-300">
                    {curr ?? "Missing / unresolved in current tender bundle."}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Right: Supporting Evidence & Reasoning */}
      <section className="flex flex-col gap-4 rounded-lg border border-[#263244] bg-[#111827] p-4 lg:col-span-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#2DD4BF]" />
            <h2 className="text-sm font-semibold">Evidence & Decision</h2>
          </div>
        </div>

        <ProvenanceBadge provenance={provenance} />

        {conflicts.length > 0 && (
          <div className="rounded-md border border-[#FBBF24]/30 bg-[#FBBF24]/10 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FBBF24]">
              <AlertCircle className="h-4 w-4" />
              Unresolved Conflicts ({conflicts.length})
            </div>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-200">
              {conflicts.map((c, i) => (
                <li key={i}>
                  <span className="font-mono text-[#FBBF24]">{c.field_name}:</span> {c.reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {missing.length > 0 && (
          <div className="rounded-md border border-[#FB7185]/30 bg-[#FB7185]/10 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FB7185]">
              <AlertCircle className="h-4 w-4" />
              Missing Information ({missing.length})
            </div>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-200">
              {missing.map((m, i) => (
                <li key={i}>
                  <span className="font-mono text-[#FB7185]">{m.field_name}:</span> {m.reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {activeChange ? (
          <div className="space-y-3 rounded-md border border-[#263244] bg-[#090D14] p-3 text-xs">
            <div className="font-semibold text-[#2DD4BF]">
              {FIELD_LABELS[activeChange.field_name] ?? activeChange.field_name}
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-slate-400">
              <div>Original Page: {activeChange.original_page ?? "—"}</div>
              <div>Amendment Page: {activeChange.amendment_page ?? "—"}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Relationship</div>
              <div className="mt-0.5 font-mono text-slate-200">
                {activeChange.relationship ?? "SUPERSEDES"}
              </div>
            </div>
            {activeChange.supporting_quote && (
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Document Quote
                </div>
                <blockquote className="mt-1 border-l-2 border-[#2DD4BF] pl-2.5 italic text-slate-300">
                  "{activeChange.supporting_quote}"
                </blockquote>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-md border border-[#263244] bg-[#090D14] p-3 text-xs text-slate-400">
            No confirmed field-level amendments in this case. All original tender clauses remain in
            force unless flagged above.
          </div>
        )}

        <div className="mt-auto rounded-md border border-[#263244] bg-[#090D14] p-3 text-[11px] text-slate-400">
          Note: <span className="font-mono text-slate-300">RESOLVED</span> indicates document
          amendments are consistent and evidenced; it does not certify bidder legal eligibility.
        </div>

        <TenderTimeMachine
          fieldName={selectedField ?? activeChange?.field_name ?? "submission_deadline"}
          originalValue={
            activeCase.original_requirements[
              selectedField ?? activeChange?.field_name ?? "submission_deadline"
            ] ?? null
          }
          currentValue={
            currentReqs[selectedField ?? activeChange?.field_name ?? "submission_deadline"] ?? null
          }
          changes={changes}
          conflicts={conflicts}
          onNavigatePage={onPageChange}
        />
      </section>
    </div>
  );
}
