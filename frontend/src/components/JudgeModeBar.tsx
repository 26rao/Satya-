import React from "react";
import { ChevronLeft, ChevronRight, PlayCircle, X } from "lucide-react";

export interface JudgeStep {
  title: string;
  description: string;
  tab: "investigate" | "impact" | "lab" | "eval";
  caseId: string;
  page?: number;
  field?: string | null;
}

export const JUDGE_STEPS: JudgeStep[] = [
  {
    title: "1. Open Genuine Tender Audit",
    description: "Open NJVA/2026/W-204 (DEV-03) with Original Tender on Page 1.",
    tab: "investigate",
    caseId: "DEV-03",
    page: 1,
    field: null,
  },
  {
    title: "2. Display Original Requirements",
    description: "Baseline deadline is 28 Dec 2026 and original EMD is Rs. 50,000.",
    tab: "investigate",
    caseId: "DEV-03",
    page: 1,
    field: "submission_deadline",
  },
  {
    title: "3. Configure Fictional Bidder Profile",
    description: "Bidder Digital Twin: Sahyadri MSME Engineering has Rs. 60,000 EMD budget (covers original Rs. 50,000).",
    tab: "impact",
    caseId: "DEV-03",
  },
  {
    title: "4. Mark Preparation Tasks Complete",
    description: "Check off initial preparation tasks, then trigger Amendment Shockwave when Corrigendum 2 arrives.",
    tab: "impact",
    caseId: "DEV-03",
  },
  {
    title: "5. Introduce Amendment & Live/Genuine Inference",
    description: "Click 'Run Live Patram 1.5 Audit' (if FastAPI is running) or inspect the genuine Patram 1.5 output.",
    tab: "investigate",
    caseId: "DEV-03",
    page: 2,
    field: "submission_deadline",
  },
  {
    title: "6. Show Old vs Revised Requirements",
    description: "Time Machine & Redline show 28 Dec → 31 Dec preserved while Corrigendum 2 updates EMD to Rs. 75,000.",
    tab: "investigate",
    caseId: "DEV-03",
    page: 3,
    field: "emd_amount",
  },
  {
    title: "7. Display Supporting Page Evidence",
    description: "Evidence Lab displays page-level quotes and Temporal Evidence Graph (SUPERSEDES edges).",
    tab: "lab",
    caseId: "DEV-03",
  },
  {
    title: "8. Trigger Amendment Shockwave",
    description: "Previously completed EMD task is automatically reopened with reason; unaffected tasks stay complete.",
    tab: "impact",
    caseId: "DEV-03",
  },
  {
    title: "9. Show Bidder-Specific Impact",
    description: "Bidder Digital Twin flags +Rs. 25,000 EMD increase and Rs. 15,000 actual funding shortfall (Rs. 60k vs Rs. 75k).",
    tab: "impact",
    caseId: "DEV-03",
  },
  {
    title: "10. Flag Conflicting Amendment",
    description: "Switch to DEV-04: same-day conflicting EMD corrigenda trigger REVIEW REQUIRED instead of overwriting.",
    tab: "investigate",
    caseId: "DEV-04",
    page: 2,
    field: "emd_amount",
  },
  {
    title: "11. Present Measured Evaluation Results",
    description: "Reliability Observatory shows 16/16 held-out SATYA decision accuracy vs 11/16 Baseline (with full failure analysis).",
    tab: "eval",
    caseId: "DEV-04",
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
    <div className="mb-4 space-y-2 rounded-lg border border-[#2DD4BF]/40 bg-[#111827] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <PlayCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" />
          <div>
            <div className="text-xs font-semibold text-[#2DD4BF]">
              Judge Mode ({stepIndex + 1}/{JUDGE_STEPS.length}) — {step.title}
            </div>
            <p className="text-xs text-slate-300">{step.description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
            disabled={stepIndex === 0}
            className="inline-flex items-center gap-1 rounded border border-[#263244] bg-[#090D14] px-2.5 py-1 text-xs text-slate-200 hover:border-[#2DD4BF] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>
          <button
            type="button"
            onClick={() => onStepChange(Math.min(JUDGE_STEPS.length - 1, stepIndex + 1))}
            disabled={stepIndex === JUDGE_STEPS.length - 1}
            className="inline-flex items-center gap-1 rounded border border-[#2DD4BF]/40 bg-[#2DD4BF]/15 px-2.5 py-1 text-xs font-medium text-[#2DD4BF] hover:bg-[#2DD4BF]/25 disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:text-slate-200"
            aria-label="Exit Judge Mode"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Challenge Arena */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[#263244] pt-2 text-[11px]">
        <span className="font-semibold text-slate-400">Challenge Arena:</span>
        <button
          type="button"
          onClick={() => onLaunchChallenge("DEV-04")}
          className="rounded border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-2 py-0.5 text-[#FBBF24] hover:bg-[#FBBF24]/20"
        >
          Same-Day Conflict (DEV-04)
        </button>
        <button
          type="button"
          onClick={() => onLaunchChallenge("X-19")}
          className="rounded border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2 py-0.5 text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
        >
          Implicit Amendment (X-19)
        </button>
        <button
          type="button"
          onClick={() => onLaunchChallenge("DEV-05")}
          className="rounded border border-[#FB7185]/30 bg-[#FB7185]/10 px-2 py-0.5 text-[#FB7185] hover:bg-[#FB7185]/20"
        >
          Unrelated Tender Ref (DEV-05)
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
              title={apiOnline ? "Run live Patram 1.5 audit on an uploaded PDF" : "Start FastAPI backend to enable live PDF upload"}
              className="rounded border border-[#34D399]/30 bg-[#34D399]/10 px-2 py-0.5 text-[#34D399] hover:bg-[#34D399]/20 disabled:opacity-40"
            >
              Upload Unfamiliar PDF {apiOnline ? "(Live)" : "(API Offline)"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
