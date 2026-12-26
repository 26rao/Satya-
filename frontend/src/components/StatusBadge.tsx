import React from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from "lucide-react";
import type { DecisionType } from "../types/satya";

export function DecisionBadge({ decision }: { decision: DecisionType }) {
  if (decision === "RESOLVED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#34D399]/30 bg-[#34D399]/10 px-2.5 py-1 text-xs font-medium text-[#34D399]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        RESOLVED
      </span>
    );
  }
  if (decision === "REVIEW REQUIRED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-2.5 py-1 text-xs font-medium text-[#FBBF24]">
        <AlertTriangle className="h-3.5 w-3.5" />
        REVIEW REQUIRED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FB7185]/30 bg-[#FB7185]/10 px-2.5 py-1 text-xs font-medium text-[#FB7185]">
      <HelpCircle className="h-3.5 w-3.5" />
      INCOMPLETE
    </span>
  );
}

export function ProvenanceBadge({ provenance }: { provenance: string }) {
  const isRecorded =
    provenance === "manual_playground_capture" || provenance === "official_api_export";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-mono ${
        isRecorded
          ? "border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]"
          : "border-[#263244] bg-[#111827] text-slate-400"
      }`}
    >
      {!isRecorded && <ShieldAlert className="h-3 w-3 text-slate-400" />}
      {isRecorded ? `RECORDED RUN (${provenance})` : "SYNTHETIC BENCHMARK REFERENCE"}
    </span>
  );
}
