import React, { useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp, FileUp, FolderSearch, ShieldAlert } from "lucide-react";
import type { CaseManifestEntry } from "../types/satya";

interface Props {
  manifest: CaseManifestEntry[];
  onUploadPdf: (file: File) => void;
  onSelectSample: (caseId: string) => void;
  apiOnline: boolean;
  apiBusy: boolean;
}

const SAMPLES = [
  {
    caseId: "DEV-03",
    title: "Financial and deadline revision",
    subtitle: "Sequential corrigenda: deadline extended to 31 Dec, then EMD raised from ₹50,000 to ₹75,000 while preserving the deadline.",
    tag: "2 confirmed changes",
    tagCls: "text-[#15803D] bg-[#15803D]/10 border-[#15803D]/20",
  },
  {
    caseId: "FINAL-01",
    title: "Comprehensive amendment audit",
    subtitle: "Multi-corrigendum tender revising deadlines, EMD, performance security, turnover, experience, eligibility, certificates, and portal.",
    tag: "9 confirmed changes",
    tagCls: "text-[#183B56] bg-[#183B56]/10 border-[#183B56]/20",
  },
  {
    caseId: "DEV-04",
    title: "Conflicting amendments",
    subtitle: "Two same-day corrigenda state contradictory EMD amounts (₹80,000 vs ₹1,20,000) without clear precedence.",
    tag: "Escalated for review",
    tagCls: "text-[#B45309] bg-[#B45309]/10 border-[#B45309]/20",
  },
];

export function OverviewScreen({
  manifest,
  onUploadPdf,
  onSelectSample,
  apiOnline,
  apiBusy,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <div className="mx-auto max-w-5xl py-6 space-y-8">
      {/* Hero */}
      <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 sm:p-10 shadow-xs">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#FAFAF9] px-3 py-1 text-xs font-medium text-[#64748B]">
            SATYA · Tender Amendment Intelligence
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#17212B] sm:text-4xl">
            Never miss a tender change.
          </h1>
          <p className="text-base leading-relaxed text-[#64748B]">
            Understand what changed in your tender documents, how it affects your business, and what
            you need to do next.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <input
              ref={fileRef}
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
              onClick={() => fileRef.current?.click()}
              disabled={apiBusy}
              className="inline-flex items-center gap-2 rounded-lg bg-[#183B56] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#122D42] disabled:opacity-50"
            >
              <FileUp className="h-4 w-4" />
              {apiBusy ? "Auditing document..." : "Upload tender documents"}
            </button>

            <button
              type="button"
              onClick={() => onSelectSample("DEV-03")}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#17212B] transition hover:bg-[#FAFAF9]"
            >
              <FolderSearch className="h-4 w-4 text-[#183B56]" />
              Explore a sample audit
            </button>
          </div>

          {!apiOnline && (
            <p className="flex items-center gap-1.5 pt-1 text-xs text-[#64748B]">
              <ShieldAlert className="h-3.5 w-3.5 text-[#B45309]" />
              Live upload requires the local FastAPI backend (`uvicorn scripts.api_server:app`). Sample audits work offline immediately.
            </p>
          )}
        </div>
      </section>

      {/* Three Clearly Labelled Sample Experiences */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#17212B]">Sample tender audits</h2>
          <span className="text-xs text-[#64748B]">Synthetic demonstration bundles</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {SAMPLES.map((s) => (
            <button
              key={s.caseId}
              type="button"
              onClick={() => onSelectSample(s.caseId)}
              className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 text-left transition hover:border-[#183B56]/40"
            >
              <div className="space-y-2.5">
                <span className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium ${s.tagCls}`}>
                  {s.tag}
                </span>
                <h3 className="text-sm font-semibold text-[#17212B] group-hover:text-[#183B56]">
                  {s.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#64748B]">{s.subtitle}</p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#183B56]">
                Open audit
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Advanced Benchmark Selector (Collapsed by Default) */}
      <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-5 py-3">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-medium text-[#64748B] hover:text-[#17212B]"
        >
          <span>Advanced: Browse all benchmark cases ({manifest.length})</span>
          {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showAdvanced && (
          <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#E2E8F0] pt-3 sm:grid-cols-2 md:grid-cols-3">
            {manifest.map((c) => (
              <button
                key={c.case_id}
                type="button"
                onClick={() => onSelectSample(c.case_id)}
                className="rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] px-3 py-2 text-left text-xs hover:border-[#183B56]"
              >
                <div className="font-mono text-[11px] font-semibold text-[#183B56]">{c.case_id}</div>
                <div className="truncate text-[#17212B]">{c.title}</div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
