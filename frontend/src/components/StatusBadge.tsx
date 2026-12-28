import React from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, Info } from "lucide-react";
import type { DecisionType } from "../types/satya";

export function DecisionBadge({ decision }: { decision: DecisionType }) {
  if (decision === "RESOLVED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#15803D]/25 bg-[#15803D]/10 px-2.5 py-1 text-xs font-medium text-[#15803D]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Verified & Consistent
      </span>
    );
  }
  if (decision === "REVIEW REQUIRED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#B45309]/25 bg-[#B45309]/10 px-2.5 py-1 text-xs font-medium text-[#B45309]">
        <AlertTriangle className="h-3.5 w-3.5" />
        Needs Human Review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#B91C1C]/25 bg-[#B91C1C]/10 px-2.5 py-1 text-xs font-medium text-[#B91C1C]">
      <HelpCircle className="h-3.5 w-3.5" />
      Incomplete Information
    </span>
  );
}

export function ProvenanceBadge({ provenance }: { provenance: string }) {
  const isLive = provenance === "official_api_export";
  const isRecorded = provenance === "manual_playground_capture";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
        isLive
          ? "border-[#15803D]/25 bg-[#15803D]/5 text-[#15803D]"
          : isRecorded
            ? "border-[#183B56]/25 bg-[#183B56]/5 text-[#183B56]"
            : "border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B]"
      }`}
    >
      <Info className="h-3 w-3" />
      {isLive
        ? "Live Patram 1.5 Inference"
        : isRecorded
          ? "Genuine Recorded Run"
          : "Synthetic Benchmark Reference"}
    </span>
  );
}
