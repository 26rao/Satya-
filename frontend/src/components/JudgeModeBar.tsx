import React from "react";
import { ChevronLeft, ChevronRight, PlayCircle, X } from "lucide-react";

export interface JudgeStep {
  title: string;
  description: string;
  tab: "overview" | "summary" | "review" | "impact" | "checklist" | "map" | "eval";
  caseId: string;
  page?: number;
  field?: string | null;
}

export const JUDGE_STEPS: JudgeStep[] = [
  {
    title: "1. Introduce the tender",
    description: "Open NJVA/2026/W-204 (DEV-03) and inspect its plain-language Tender Summary.",
    tab: "summary",
    caseId: "DEV-03",
    page: 1,
    field: null,
  },
  {
    title: "2. Show confirmed amendments",
    description: "Corrigendum 1 extends the deadline to 31 Dec; Corrigendum 2 raises EMD to ₹75,000 while keeping the deadline.",
    tab: "summary",
    caseId: "DEV-03",
    page: 2,
    field: "submission_deadline",
  },
  {
    title: "3. Inspect original & revised evidence",
    description: "Side-by-side clause comparison and page-level PDF evidence on Page 3.",
    tab: "review",
    caseId: "DEV-03",
    page: 3,
    field: "emd_amount",
  },
  {
    title: "4. Show bidder-specific consequences",
    description: "My Business Profile flags a +₹25,000 EMD increase and a ₹15,000 actual funding shortfall (₹60k budget vs ₹75k).",
    tab: "impact",
    caseId: "DEV-03",
  },
  {
    title: "5. Demonstrate reopened preparation tasks",
    description: "Action Checklist reopens affected financial tasks with clear reasons while preserving unaffected tasks.",
    tab: "checklist",
    caseId: "DEV-03",
  },
  {
    title: "6. Show conflicting amendment escalated",
    description: "Switch to DEV-04: same-day conflicting EMDs (₹80,000 vs ₹1,20,000) escalate to Human Review.",
    tab: "summary",
    caseId: "DEV-04",
    page: 2,
    field: "emd_amount",
  },
  {
    title: "7. Present genuine evaluation results",
    description: "Accuracy & Testing shows 16/16 held-out SATYA decision accuracy, 34/40 SATYABENCH-X, and native Playground results.",
    tab: "eval",
    caseId: "DEV-04",
  },
  {
    title: "8. Export the report",
    description: "Download the Bid Readiness PDF or JSON report from Action Checklist.",
    tab: "checklist",
    caseId: "DEV-03",
  },
];

interface Props {
  stepIndex: number;
  onStepChange: (idx: number) => void;
  onClose: () => void;
  onLaunchChallenge: (caseId: string) => void;
  onUploadPdf?: (file: File) => void;
  apiOnline?: boolean;
}

export function JudgeModeBar({
  stepIndex,
  onStepChange,
  onClose,
  onLaunchChallenge,
  onUploadPdf,
  apiOnline,
}: Props) {
  const step = JUDGE_STEPS[stepIndex];
  const uploadRef = React.useRef<HTMLInputElement>(null);

  return (
    <div className="mb-6 space-y-2.5 rounded-xl border border-[#183B56]/25 bg-[#FFFFFF] px-5 py-3.5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <PlayCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#183B56]" />
          <div>
            <div className="text-xs font-semibold text-[#183B56]">
              Guided Demo ({stepIndex + 1}/{JUDGE_STEPS.length}) — {step.title}
            </div>
            <p className="text-xs text-[#64748B]">{step.description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
            disabled={stepIndex === 0}
            className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#FAFAF9] px-2.5 py-1 text-xs text-[#17212B] hover:border-[#183B56] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>
          <button
            type="button"
            onClick={() => onStepChange(Math.min(JUDGE_STEPS.length - 1, stepIndex + 1))}
            disabled={stepIndex === JUDGE_STEPS.length - 1}
            className="inline-flex items-center gap-1 rounded-md bg-[#183B56] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#122D42] disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#64748B] hover:text-[#17212B]"
            aria-label="Exit Judge Mode"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-2.5 text-[11px]">
        <span className="font-medium text-[#64748B]">Challenge Arena:</span>
        <button
          type="button"
          onClick={() => onLaunchChallenge("DEV-04")}
          className="rounded-md border border-[#B45309]/25 bg-[#B45309]/5 px-2.5 py-0.5 font-medium text-[#B45309] hover:bg-[#B45309]/10"
        >
          Same-Day Conflict (DEV-04)
        </button>
        <button
          type="button"
          onClick={() => onLaunchChallenge("X-19")}
          className="rounded-md border border-[#183B56]/25 bg-[#183B56]/5 px-2.5 py-0.5 font-medium text-[#183B56] hover:bg-[#183B56]/10"
        >
          Implicit Amendment (X-19)
        </button>
        <button
          type="button"
          onClick={() => onLaunchChallenge("DEV-05")}
          className="rounded-md border border-[#B91C1C]/25 bg-[#B91C1C]/5 px-2.5 py-0.5 font-medium text-[#B91C1C] hover:bg-[#B91C1C]/10"
        >
          Wrong Tender Ref (DEV-05)
        </button>
        {onUploadPdf && (
          <>
            <input
              ref={uploadRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadPdf(f);
              }}
            />
            <button
              type="button"
              onClick={() => uploadRef.current?.click()}
              disabled={!apiOnline}
              className="rounded-md border border-[#15803D]/25 bg-[#15803D]/5 px-2.5 py-0.5 font-medium text-[#15803D] hover:bg-[#15803D]/10 disabled:opacity-40"
            >
              Upload PDF {apiOnline ? "(Live Patram)" : "(API Offline)"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
