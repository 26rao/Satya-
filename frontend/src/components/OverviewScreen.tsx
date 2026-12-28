import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  FileUp,
  FolderSearch,
  History,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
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
    subtitle:
      "Sequential corrigenda: deadline extended to 31 Dec, then EMD raised from ₹50,000 to ₹75,000 while preserving the deadline.",
    tag: "2 confirmed changes",
    tagCls: "text-[#15803D] bg-[#15803D]/10 border-[#15803D]/20",
    metric: "+₹25,000 EMD",
  },
  {
    caseId: "FINAL-01",
    title: "Comprehensive amendment audit",
    subtitle:
      "Multi-corrigendum tender revising deadlines, EMD, performance security, turnover, experience, eligibility, certificates, and portal.",
    tag: "9 confirmed changes",
    tagCls: "text-[#183B56] bg-[#183B56]/10 border-[#183B56]/20",
    metric: "3 documents",
  },
  {
    caseId: "DEV-04",
    title: "Conflicting amendments",
    subtitle:
      "Two same-day corrigenda state contradictory EMD amounts (₹80,000 vs ₹1,20,000) without clear precedence.",
    tag: "Escalated for review",
    tagCls: "text-[#B45309] bg-[#B45309]/10 border-[#B45309]/20",
    metric: "Human review",
  },
];

type StageId = "original" | "amended" | "impact" | "action";

const HERO_STAGES: Array<{
  id: StageId;
  step: string;
  label: string;
  docLabel: string;
  pageLabel: string;
  badge: string;
  badgeCls: string;
  headline: string;
  clauseQuote: string;
  previousValue: string;
  currentValue: string;
  impactTitle: string;
  impactDetail: string;
  actionText: string;
}> = [
  {
    id: "original",
    step: "01",
    label: "Original tender",
    docLabel: "01_original_tender.pdf",
    pageLabel: "Page 1 of 3",
    badge: "Baseline requirement",
    badgeCls: "border-[#E2E8F0] bg-[#FAFAF9] text-[#64748B]",
    headline: "Initial bid terms extracted",
    clauseQuote: "Earnest Money Deposit (EMD): Rs. 50,000. Last date of submission: 28 December 2026 at 15:00 hrs.",
    previousValue: "Rs. 50,000",
    currentValue: "Rs. 50,000",
    impactTitle: "Baseline captured",
    impactDetail: "Minimum turnover Rs. 25 Lakhs and original submission terms recorded with page anchors.",
    actionText: "Baseline checklist ready (3 preparation tasks)",
  },
  {
    id: "amended",
    step: "02",
    label: "Amended requirement",
    docLabel: "03_corrigendum_2.pdf",
    pageLabel: "Page 3 of 3",
    badge: "Confirmed revision",
    badgeCls: "border-[#15803D]/25 bg-[#15803D]/10 text-[#15803D]",
    headline: "Explicit field-level update",
    clauseQuote: "\"EMD revised to Rs. 75,000. All other terms including revised submission deadline remain unchanged.\"",
    previousValue: "Rs. 50,000",
    currentValue: "Rs. 75,000",
    impactTitle: "Deadline preserved · EMD updated",
    impactDetail: "Corrigendum 1 deadline (31 Dec 2026) stays in force while EMD supersedes Page 1.",
    actionText: "2 confirmed changes linked to Pages 2 & 3",
  },
  {
    id: "impact",
    step: "03",
    label: "Financial impact",
    docLabel: "My Business Profile",
    pageLabel: "₹60,000 EMD budget",
    badge: "Actual shortfall",
    badgeCls: "border-[#B91C1C]/25 bg-[#B91C1C]/10 text-[#B91C1C]",
    headline: "+₹25,000 EMD increase · ₹15,000 shortfall",
    clauseQuote: "Available EMD budget (₹60,000) covered the original ₹50,000 requirement but falls short of ₹75,000.",
    previousValue: "₹60,000 budget",
    currentValue: "₹75,000 required",
    impactTitle: "Bid funding gap detected",
    impactDetail: "Distinguishes tender requirement increase (+₹25,000) from actual bidder shortfall (₹15,000).",
    actionText: "Arrange ₹15,000 additional EMD liquidity",
  },
  {
    id: "action",
    step: "04",
    label: "Required action",
    docLabel: "Action Checklist",
    pageLabel: "Task Shockwave",
    badge: "Reopened task",
    badgeCls: "border-[#B45309]/25 bg-[#B45309]/10 text-[#B45309]",
    headline: "Outdated financial prep reopened automatically",
    clauseQuote: "Previously completed task \"Prepare EMD instrument\" invalidated by Corrigendum 2 (Page 3).",
    previousValue: "Completed (₹50k)",
    currentValue: "Reopened (₹75k)",
    impactTitle: "Unaffected tasks preserved",
    impactDetail: "Turnover verification (Rs. 25 Lakhs) stays completed; only amended tasks reopen.",
    actionText: "Re-issue EMD instrument for ₹75,000 before 31 Dec",
  },
];

const CAPABILITIES = [
  {
    icon: RotateCcw,
    title: "Automatic task reopening",
    description:
      "When an amendment changes a requirement, previously completed preparation work is reopened with the exact reason — while unaffected tasks stay done.",
  },
  {
    icon: Building2,
    title: "Business impact check",
    description:
      "Compare revised EMD, turnover, and experience thresholds against your own budget and capacity to spot actual shortfalls early.",
  },
  {
    icon: FileText,
    title: "Page-linked evidence",
    description:
      "Every changed clause traces directly to its source document and page number, with side-by-side original and revised wording.",
  },
  {
    icon: History,
    title: "Revision history & conflict guard",
    description:
      "Track how each requirement evolved across corrigenda. Contradictory or missing amendments escalate for human review instead of guessing.",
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
  const [activeStageId, setActiveStageId] = useState<StageId>("amended");

  const stage = HERO_STAGES.find((s) => s.id === activeStageId) ?? HERO_STAGES[1];

  return (
    <div className="space-y-12 pb-16">
      {/* Full-bleed Editorial Hero */}
      <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-[#FFFFFF] satya-hero-ambient">
        <div className="pointer-events-none absolute inset-0 satya-hero-grid" aria-hidden="true" />

        <div className="relative mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12">
          {/* Left: Editorial Copy & Actions */}
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#FFFFFF]/90 px-3 py-1 text-xs font-medium text-[#183B56] shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-[#183B56]" />
              SATYA · Procurement Intelligence
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl font-semibold tracking-tight text-[#17212B] sm:text-5xl sm:leading-[1.08]">
                Never miss what changed.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg">
                From tender amendments to evidence-backed business decisions.
              </p>
            </div>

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
                className="inline-flex items-center gap-2 rounded-lg bg-[#183B56] px-5 py-3 text-sm font-medium text-white shadow-sm ring-1 ring-inset ring-white/15 transition hover:bg-[#122D42] disabled:opacity-50"
              >
                <FileUp className="h-4 w-4" />
                {apiBusy ? "Auditing document..." : "Upload tender documents"}
              </button>

              <button
                type="button"
                onClick={() => onSelectSample("DEV-03")}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-5 py-3 text-sm font-medium text-[#17212B] shadow-2xs transition hover:border-[#183B56]/35 hover:bg-[#FAFAF9]"
              >
                <FolderSearch className="h-4 w-4 text-[#183B56]" />
                Explore a sample audit
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                Page-level PDF evidence
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                Conflict & gap escalation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                Bidder shortfall calculation
              </span>
            </div>

            {!apiOnline && (
              <p className="flex items-center gap-1.5 text-xs text-[#64748B]">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                Live PDF upload uses the local FastAPI backend. Sample audits below work offline immediately.
              </p>
            )}
          </div>

          {/* Right: Interactive Document-to-Decision Signature Visual */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl border border-[#E2E8F0] bg-[#FAFAF9]/85 p-4 sm:p-6 satya-surface">
              {/* Top Bar of Signature Visual */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] font-medium text-[#183B56]">
                    NJVA/2026/W-204
                  </span>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    Genuine Sample Audit · DEV-03
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectSample("DEV-03")}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#183B56] hover:underline"
                >
                  Open full audit
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              {/* 4-Stage Interactive Flow Selector */}
              <div className="mb-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {HERO_STAGES.map((item) => {
                  const active = item.id === activeStageId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveStageId(item.id)}
                      className={`rounded-lg border px-2.5 py-2 text-left transition ${
                        active
                          ? "border-[#183B56] bg-[#FFFFFF] shadow-2xs"
                          : "border-transparent bg-[#FFFFFF]/55 hover:border-[#E2E8F0] hover:bg-[#FFFFFF]"
                      }`}
                    >
                      <div className="font-mono text-[10px] text-[#64748B]">{item.step}</div>
                      <div
                        className={`truncate text-xs font-medium ${
                          active ? "text-[#183B56]" : "text-[#17212B]"
                        }`}
                      >
                        {item.label}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Layered Glass Document + Decision Canvas */}
              <div className="relative min-h-[260px]">
                {/* Back Document Sheet (subtle layered depth) */}
                <div
                  className="pointer-events-none absolute -top-1.5 right-3 left-3 h-8 rounded-t-xl border border-b-0 border-[#E2E8F0] bg-[#FFFFFF]/70"
                  aria-hidden="true"
                />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={stage.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="relative rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                      <div className="flex items-center gap-2 text-xs">
                        <FileText className="h-3.5 w-3.5 text-[#183B56]" />
                        <span className="font-mono text-[11px] text-[#17212B]">
                          {stage.docLabel}
                        </span>
                        <span className="text-[#64748B]">· {stage.pageLabel}</span>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${stage.badgeCls}`}
                      >
                        {stage.badge}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="text-sm font-semibold text-[#17212B]">{stage.headline}</div>
                      <div className="rounded-lg border-l-2 border-[#183B56] bg-[#FAFAF9] px-3.5 py-2.5 text-xs leading-relaxed text-[#17212B]">
                        {stage.clauseQuote}
                      </div>
                    </div>

                    {/* Floating Glass Financial / Value Comparison Strip */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="satya-glass rounded-lg border border-[#E2E8F0] p-3">
                        <div className="text-[11px] text-[#64748B]">Before → After</div>
                        <div className="mt-1 flex items-center gap-2 text-xs tabular-nums">
                          <span className="text-[#64748B] line-through">{stage.previousValue}</span>
                          <ArrowRight className="h-3 w-3 text-[#64748B]" />
                          <span className="font-semibold text-[#17212B]">{stage.currentValue}</span>
                        </div>
                      </div>

                      <div className="satya-glass rounded-lg border border-[#E2E8F0] p-3">
                        <div className="text-[11px] font-medium text-[#183B56]">
                          {stage.impactTitle}
                        </div>
                        <div className="mt-0.5 text-[11px] leading-snug text-[#64748B]">
                          {stage.impactDetail}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] px-3.5 py-2 text-xs">
                      <span className="flex items-center gap-2 font-medium text-[#17212B]">
                        {stage.id === "impact" ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-[#B91C1C]" />
                        ) : stage.id === "action" ? (
                          <Clock className="h-3.5 w-3.5 text-[#B45309]" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                        )}
                        {stage.actionText}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Container (8-point spacing) */}
      <div className="mx-auto max-w-[1360px] space-y-12 px-4 sm:px-6">
        {/* Three Clearly Labelled Sample Experiences */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#17212B]">
                Sample tender audits
              </h2>
              <p className="text-xs text-[#64748B]">
                Inspect real amendment chains, financial impact, and conflict escalation on synthetic tender bundles.
              </p>
            </div>
            <span className="text-xs text-[#64748B]">Synthetic demonstration bundles</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {SAMPLES.map((s) => (
              <button
                key={s.caseId}
                type="button"
                onClick={() => onSelectSample(s.caseId)}
                className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 text-left satya-surface transition hover:-translate-y-0.5 hover:border-[#183B56]/40"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium ${s.tagCls}`}
                    >
                      {s.tag}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                      {s.metric}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#17212B] group-hover:text-[#183B56]">
                    {s.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#64748B]">{s.subtitle}</p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#183B56]">
                  Open audit
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Product Differentiation Pillars (Plain Language) */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[#17212B]">
              Built for bid teams who cannot afford missed clauses
            </h2>
            <p className="text-xs text-[#64748B]">
              Every requirement change flows straight into your financial impact and preparation checklist.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 space-y-2.5"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] text-[#183B56]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#17212B]">{cap.title}</h3>
                  <p className="text-xs leading-relaxed text-[#64748B]">{cap.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Advanced Benchmark Selector (Collapsed by Default) */}
        <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-5 py-3.5">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-medium text-[#64748B] hover:text-[#17212B]"
          >
            <span>Advanced: Browse all benchmark cases ({manifest.length})</span>
            {showAdvanced ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showAdvanced && (
            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#E2E8F0] pt-3 sm:grid-cols-2 md:grid-cols-3">
              {manifest.map((c) => (
                <button
                  key={c.case_id}
                  type="button"
                  onClick={() => onSelectSample(c.case_id)}
                  className="rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] px-3 py-2 text-left text-xs transition hover:border-[#183B56]"
                >
                  <div className="font-mono text-[11px] font-semibold text-[#183B56]">
                    {c.case_id}
                  </div>
                  <div className="truncate text-[#17212B]">{c.title}</div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
