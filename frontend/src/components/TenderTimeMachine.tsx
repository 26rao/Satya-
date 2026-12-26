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
    <div className="space-y-3 rounded-lg border border-[#263244] bg-[#111827] p-4 text-xs">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-semibold text-slate-200">
          <Clock className="h-4 w-4 text-[#2DD4BF]" />
          Tender Time Machine — {FIELD_LABELS[fieldName] ?? fieldName}
        </h3>
        <span className="font-mono text-[10px] text-slate-400">Page-level provenance</span>
      </div>

      {/* Timeline */}
      <div className="space-y-2 border-l border-[#263244] pl-3">
        <button
          type="button"
          onClick={() => onNavigatePage(1)}
          className="block w-full rounded border border-[#263244] bg-[#090D14] px-3 py-2 text-left hover:border-[#2DD4BF]"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-slate-400">ORIGINAL TENDER (PAGE 1)</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
              {fieldChanges.length > 0 ? "SUPERSEDED" : fieldConflicts.length > 0 ? "CONTESTED" : "PRESERVED"}
            </span>
          </div>
          <div className="mt-1 text-slate-200">{originalValue ?? "Not specified"}</div>
        </button>

        {fieldChanges.map((ch, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => ch.amendment_page && onNavigatePage(ch.amendment_page)}
            className="block w-full rounded border border-[#2DD4BF]/30 bg-[#2DD4BF]/5 px-3 py-2 text-left hover:border-[#2DD4BF]"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-[#2DD4BF]">
                CORRIGENDUM (PAGE {ch.amendment_page ?? "?"})
              </span>
              <span className="rounded bg-[#34D399]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#34D399]">
                {ch.relationship ?? "SUPERSEDES"}
              </span>
            </div>
            <div className="mt-1 text-slate-100">{ch.revised_value}</div>
          </button>
        ))}

        {fieldConflicts.map((cf, idx) => (
          <div
            key={`cf-${idx}`}
            className="rounded border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-3 py-2 text-left"
          >
            <span className="font-mono text-[10px] text-[#FBBF24]">UNRESOLVED CONFLICT</span>
            <div className="mt-1 text-slate-200">{cf.reason}</div>
          </div>
        ))}
      </div>

      {/* Visual Evidence Redlining */}
      {latestChange && (
        <div className="rounded border border-[#263244] bg-[#090D14] p-3 space-y-2">
          <div className="flex items-center gap-1.5 font-semibold text-slate-300">
            <FileDiff className="h-3.5 w-3.5 text-[#2DD4BF]" />
            Visual Evidence Redline (Page 1 vs Page {latestChange.amendment_page ?? "?"})
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded border border-[#FB7185]/20 bg-[#FB7185]/5 p-2 leading-relaxed">
              <div className="mb-1 font-mono text-[10px] text-[#FB7185]">ORIGINAL (P1)</div>
              {oldWords.map((w, i) => (
                <span
                  key={i}
                  className={!newSet.has(w) ? "bg-[#FB7185]/25 text-[#FB7185] line-through px-0.5 rounded mr-1" : "text-slate-300 mr-1"}
                >
                  {w}
                </span>
              ))}
            </div>
            <div className="rounded border border-[#34D399]/20 bg-[#34D399]/5 p-2 leading-relaxed">
              <div className="mb-1 font-mono text-[10px] text-[#34D399]">
                AMENDED (P{latestChange.amendment_page ?? "?"})
              </div>
              {newWords.map((w, i) => (
                <span
                  key={i}
                  className={!oldSet.has(w) ? "bg-[#34D399]/25 text-[#34D399] font-medium px-0.5 rounded mr-1" : "text-slate-200 mr-1"}
                >
                  {w}
                </span>
              ))}
            </div>
          </div>
          {latestChange.supporting_quote && (
            <blockquote className="border-l-2 border-[#2DD4BF] pl-2 italic text-slate-400">
              "{latestChange.supporting_quote}"
            </blockquote>
          )}
        </div>
      )}
    </div>
  );
}
