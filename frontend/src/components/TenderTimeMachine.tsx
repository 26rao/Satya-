import React from "react";
import { Clock, FileDiff } from "lucide-react";
import type { ChangeRecord, ConflictRecord } from "../types/satya";
import { FIELD_LABELS } from "../utils/satyaData";

interface Props {
  fieldName: string;
  originalValue: string | null;
  currentValue: string | null;
  changes: ChangeRecord[];
  conflicts: ConflictRecord[];
  onNavigatePage: (page: number) => void;
}

function tokenizeWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

export function TenderTimeMachine({
  fieldName,
  originalValue,
  currentValue,
  changes,
  conflicts,
  onNavigatePage,
}: Props) {
  const fieldChanges = changes.filter((c) => c.field_name === fieldName);
  const fieldConflicts = conflicts.filter((c) => c.field_name === fieldName);
  const latestChange = fieldChanges[fieldChanges.length - 1];

  const oldWords = tokenizeWords(originalValue ?? "Not specified");
  const newWords = tokenizeWords(currentValue ?? "Unresolved / Missing");
  const oldSet = new Set(oldWords);
  const newSet = new Set(newWords);

  return (
    <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 text-xs shadow-xs">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-[#17212B]">
          <Clock className="h-4 w-4 text-[#183B56]" />
          Revision History — {FIELD_LABELS[fieldName] ?? fieldName}
        </h3>
        <span className="text-[11px] text-[#64748B]">Click any entry to jump to page</span>
      </div>

      {/* Timeline */}
      <div className="space-y-2 border-l-2 border-[#E2E8F0] pl-3">
        <button
          type="button"
          onClick={() => onNavigatePage(1)}
          className="block w-full rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] px-3 py-2.5 text-left transition hover:border-[#183B56]"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-medium text-[#64748B]">
              ORIGINAL TENDER (PAGE 1)
            </span>
            <span className="rounded bg-[#E2E8F0]/70 px-1.5 py-0.5 text-[10px] font-medium text-[#17212B]">
              {fieldChanges.length > 0 ? "Superseded" : fieldConflicts.length > 0 ? "Contested" : "Preserved"}
            </span>
          </div>
          <div className="mt-1 text-[#17212B]">{originalValue ?? "Not specified"}</div>
        </button>

        {fieldChanges.map((ch, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => ch.amendment_page && onNavigatePage(ch.amendment_page)}
            className="block w-full rounded-lg border border-[#15803D]/25 bg-[#15803D]/5 px-3 py-2.5 text-left transition hover:border-[#15803D]"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-medium text-[#15803D]">
                CORRIGENDUM (PAGE {ch.amendment_page ?? "?"})
              </span>
              <span className="rounded bg-[#15803D]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#15803D]">
                Current effective value
              </span>
            </div>
            <div className="mt-1 font-medium text-[#17212B]">{ch.revised_value}</div>
          </button>
        ))}

        {fieldConflicts.map((cf, idx) => (
          <div
            key={`cf-${idx}`}
            className="rounded-lg border border-[#B45309]/30 bg-[#B45309]/5 px-3 py-2.5 text-left"
          >
            <span className="font-mono text-[10px] font-semibold text-[#B45309]">
              UNRESOLVED CONFLICT
            </span>
            <div className="mt-1 text-[#17212B]">{cf.reason}</div>
          </div>
        ))}
      </div>

      {/* Side-by-Side Clause Comparison */}
      {latestChange && (
        <div className="space-y-2 rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] p-3.5">
          <div className="flex items-center gap-1.5 font-semibold text-[#17212B]">
            <FileDiff className="h-3.5 w-3.5 text-[#183B56]" />
            Side-by-Side Comparison (Page 1 vs Page {latestChange.amendment_page ?? "?"})
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-md border border-[#B91C1C]/20 bg-[#FFFFFF] p-2.5 leading-relaxed">
              <div className="mb-1 font-mono text-[10px] font-semibold text-[#B91C1C]">
                PREVIOUS (PAGE 1)
              </div>
              {oldWords.map((w, i) => (
                <span
                  key={i}
                  className={
                    !newSet.has(w)
                      ? "mr-1 rounded bg-[#B91C1C]/10 px-0.5 text-[#B91C1C] line-through"
                      : "mr-1 text-[#64748B]"
                  }
                >
                  {w}
                </span>
              ))}
            </div>
            <div className="rounded-md border border-[#15803D]/20 bg-[#FFFFFF] p-2.5 leading-relaxed">
              <div className="mb-1 font-mono text-[10px] font-semibold text-[#15803D]">
                REVISED (PAGE {latestChange.amendment_page ?? "?"})
              </div>
              {newWords.map((w, i) => (
                <span
                  key={i}
                  className={
                    !oldSet.has(w)
                      ? "mr-1 rounded bg-[#15803D]/10 px-0.5 font-medium text-[#15803D]"
                      : "mr-1 text-[#17212B]"
                  }
                >
                  {w}
                </span>
              ))}
            </div>
          </div>
          {latestChange.supporting_quote && (
            <blockquote className="border-l-2 border-[#183B56] pl-2.5 italic text-[#64748B]">
              "{latestChange.supporting_quote}"
            </blockquote>
          )}
        </div>
      )}
    </div>
  );
}
