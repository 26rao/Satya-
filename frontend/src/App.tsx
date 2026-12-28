import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Building2,
  CheckSquare,
  ClipboardList,
  FileSearch,
  Home,
  Network,
  PlayCircle,
  ShieldCheck,
} from "lucide-react";
import { ActionChecklistScreen } from "./components/ActionChecklistScreen";
import { BidderTwinPanel } from "./components/BidderTwinPanel";
import { EvaluationScreen } from "./components/EvaluationScreen";
import { ImpactMapScreen } from "./components/ImpactMapScreen";
import { InvestigationScreen } from "./components/InvestigationScreen";
import { JUDGE_STEPS, JudgeModeBar } from "./components/JudgeModeBar";
import { OverviewScreen } from "./components/OverviewScreen";
import { TenderSummaryScreen } from "./components/TenderSummaryScreen";
import type {
  CaseManifestEntry,
  EvaluationSummary,
  GroundTruthCase,
  ImportedRunResult,
} from "./types/satya";
import { FICTIONAL_BIDDER_PRESETS, type BidderProfile } from "./utils/bidderTwin";
import { computeTenderConsequences } from "./utils/consequenceEngine";
import { buildChecklist, fetchGroundTruth, fetchManifest, getApiBaseUrl } from "./utils/satyaData";
import type { ShockwaveTask, TaskHistoryEntry } from "./utils/shockwave";

type TabId = "overview" | "summary" | "review" | "impact" | "checklist" | "map" | "eval";

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "overview", label: "Overview", icon: Home },
  { id: "summary", label: "Tender Summary", icon: ClipboardList },
  { id: "review", label: "Document Review", icon: FileSearch },
  { id: "impact", label: "Business Impact", icon: Building2 },
  { id: "checklist", label: "Action Checklist", icon: CheckSquare },
  { id: "map", label: "Impact Map", icon: Network },
  { id: "eval", label: "Accuracy & Testing", icon: BarChart3 },
];

export default function App() {
  const [manifest, setManifest] = useState<CaseManifestEntry[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>("DEV-03");
  const [uploadedCase, setUploadedCase] = useState<GroundTruthCase | null>(null);
  const [activeCase, setActiveCase] = useState<GroundTruthCase | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [activePage, setActivePage] = useState<number>(1);
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [judgeMode, setJudgeMode] = useState<boolean>(false);
  const [judgeStep, setJudgeStep] = useState<number>(0);

  const [evaluation, setEvaluation] = useState<EvaluationSummary | null>(null);
  const [importedRuns, setImportedRuns] = useState<ImportedRunResult[]>([]);
  const [apiOnline, setApiOnline] = useState<boolean>(false);
  const [apiBusy, setApiBusy] = useState<boolean>(false);

  const [bidderProfile, setBidderProfile] = useState<BidderProfile>(FICTIONAL_BIDDER_PRESETS[0]);
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [ackBaseline, setAckBaseline] = useState<Record<string, string | null>>({});
  const [shockwaveActive, setShockwaveActive] = useState<boolean>(false);
  const [taskHistory, setTaskHistory] = useState<TaskHistoryEntry[]>([]);

  const apiBase = getApiBaseUrl();

  useEffect(() => {
    if (!apiBase) {
      setApiOnline(false);
      return;
    }
    fetch(`${apiBase}/api/health`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setApiOnline(Boolean(d?.patram_configured)))
      .catch(() => setApiOnline(false));
  }, [apiBase]);

  useEffect(() => {
    fetchManifest()
      .then((cases) => setManifest(cases))
      .catch((err) => setLoadError(err instanceof Error ? err.message : "Failed to load manifest"));
  }, []);

  useEffect(() => {
    if (!selectedCaseId) return;
    if (uploadedCase && selectedCaseId === uploadedCase.case_id) {
      setActiveCase(uploadedCase);
      setLoadError(null);
      return;
    }
    fetchGroundTruth(selectedCaseId)
      .then((gt) => {
        setActiveCase(gt);
        setLoadError(null);
        try {
          const saved = localStorage.getItem(`satya_checklist_${gt.case_id}`);
          setCompleted(saved ? JSON.parse(saved) : {});
        } catch {
          setCompleted({});
        }
        setAckBaseline({});
        setShockwaveActive(false);
        setTaskHistory([]);
      })
      .catch((err) => setLoadError(err instanceof Error ? err.message : "Failed to load case"));
  }, [selectedCaseId, uploadedCase]);

  const satyaRun =
    importedRuns.find((r) => r.case_id === selectedCaseId && r.system !== "baseline") ?? null;

  const changes = satyaRun ? satyaRun.confirmed_amendments : activeCase?.expected_changes ?? [];
  const conflicts = satyaRun ? satyaRun.unresolved_conflicts : activeCase?.expected_conflicts ?? [];
  const missing = satyaRun ? satyaRun.missing_information : activeCase?.expected_missing ?? [];
  const currentReqs = satyaRun
    ? satyaRun.current_requirements
    : activeCase?.expected_current_requirements ?? {};

  const baseTasks: ShockwaveTask[] = useMemo(() => {
    if (!activeCase) return [];
    return buildChecklist(activeCase, satyaRun).map((item) => ({
      id: item.id,
      field_name: item.field_name,
      group: item.group,
      title: item.action,
      baselineValue: activeCase.original_requirements[item.field_name] ?? null,
      effectiveValue: currentReqs[item.field_name] ?? null,
      status: completed[item.id] ? "completed" : "pending",
    }));
  }, [activeCase, satyaRun, currentReqs, completed]);

  const consequenceBundle = useMemo(
    () =>
      computeTenderConsequences({
        documents: activeCase?.documents ?? [],
        originalRequirements: activeCase?.original_requirements ?? {},
        currentRequirements: currentReqs,
        changes,
        conflicts,
        missing,
        bidderProfile,
        tasks: baseTasks,
        completedMap: completed,
        acknowledgedBaseline: ackBaseline,
        shockwaveActive,
      }),
    [
      activeCase,
      currentReqs,
      changes,
      conflicts,
      missing,
      bidderProfile,
      baseTasks,
      completed,
      ackBaseline,
      shockwaveActive,
    ]
  );

  const toggleTask = (task: ShockwaveTask) => {
    if (!activeCase) return;
    const nextDone = task.status !== "completed";
    setCompleted((prev) => {
      const next = { ...prev, [task.id]: nextDone };
      try {
        localStorage.setItem(`satya_checklist_${activeCase.case_id}`, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
    if (nextDone) {
      setAckBaseline((prev) => ({
        ...prev,
        [task.id]: shockwaveActive ? task.effectiveValue : task.baselineValue,
      }));
      setTaskHistory((prev) => [
        {
          timestamp: new Date().toLocaleTimeString(),
          taskId: task.id,
          event: "COMPLETED",
          detail: `Marked complete: ${task.title}`,
        },
        ...prev,
      ]);
    }
  };

  const triggerShockwave = () => {
    if (!activeCase) return;
    const acks: Record<string, string | null> = { ...ackBaseline };
    baseTasks.forEach((t) => {
      if (completed[t.id] && !(t.id in acks)) {
        acks[t.id] = activeCase.original_requirements[t.field_name] ?? null;
      }
    });
    setAckBaseline(acks);
    setShockwaveActive(true);
  };

  const runLiveAudit = async () => {
    if (!selectedCaseId || apiBusy || !apiBase) return;
    setApiBusy(true);
    setLoadError(null);
    try {
      const res = await fetch(`${apiBase}/api/audit/case/${selectedCaseId}`, { method: "POST" });
      if (!res.ok) throw new Error(`API audit failed (${res.status})`);
      const run = (await res.json()) as ImportedRunResult;
      setImportedRuns((prev) => [
        ...prev.filter((p) => !(p.case_id === run.case_id && p.system !== "baseline")),
        run,
      ]);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Live API audit failed");
    } finally {
      setApiBusy(false);
    }
  };

  const uploadLivePdf = async (file: File) => {
    if (!apiBase) {
      setLoadError("Live PDF inference is only active in the local FastAPI workspace. Explore sample audits below.");
      return;
    }
    setApiBusy(true);
    setLoadError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${apiBase}/api/audit/upload`, { method: "POST", body: form });
      if (!res.ok) throw new Error(`Upload audit failed (${res.status})`);
      const run = (await res.json()) as ImportedRunResult;
      const blobUrl = URL.createObjectURL(file);
      const docCount = Math.max(
        run.total_pages ?? 1,
        ...run.confirmed_amendments.map((c) => c.amendment_page ?? 1),
        1
      );
      const customCase: GroundTruthCase = {
        case_id: run.case_id,
        split: "test",
        category: "live_upload",
        title: file.name,
        tender_reference: run.tender_reference ?? "Uploaded Tender",
        expected_decision: run.overall_decision,
        bundle_pdf: blobUrl,
        total_pages: docCount,
        documents: run.documents_processed ?? [file.name],
        original_requirements: run.original_requirements ?? run.current_requirements,
        expected_current_requirements: run.current_requirements,
        expected_changes: run.confirmed_amendments,
        expected_conflicts: run.unresolved_conflicts,
        expected_missing: run.missing_information,
      };
      setUploadedCase(customCase);
      setActiveCase(customCase);
      setSelectedCaseId(run.case_id);
      setActivePage(1);
      setSelectedField(null);
      setImportedRuns((prev) => [
        ...prev.filter((p) => !(p.case_id === run.case_id && p.system !== "baseline")),
        run,
      ]);
      setActiveTab("summary");
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? `${err.message}. If Render is waking from cold start, wait 15 seconds and retry, or explore a sample audit.`
          : "Upload audit failed"
      );
    } finally {
      setApiBusy(false);
    }
  };

  const applyJudgeStep = (idx: number) => {
    const step = JUDGE_STEPS[idx];
    setJudgeStep(idx);
    setActiveTab(step.tab);
    setSelectedCaseId(step.caseId);
    if (step.page !== undefined) setActivePage(step.page);
    if (step.field !== undefined) setSelectedField(step.field);
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#17212B]">
      {/* Compact Linear-style Top Header */}
      <header className="sticky top-0 z-20 border-b border-[#E2E8F0]/90 bg-[#FFFFFF]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#183B56] text-white shadow-xs ring-1 ring-[#183B56]/20">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-[#17212B]">SATYA</div>
              <div className="text-[11px] text-[#64748B]">Tender Amendment Intelligence</div>
            </div>
          </button>

          <div className="flex items-center gap-2.5">
            {activeCase && (
              <span className="hidden rounded-md border border-[#E2E8F0] bg-[#FAFAF9] px-2.5 py-1 font-mono text-[11px] text-[#64748B] sm:inline-block">
                {activeCase.tender_reference}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setJudgeMode(true);
                applyJudgeStep(0);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#183B56]/20 bg-[#183B56]/5 px-3 py-1.5 text-xs font-medium text-[#183B56] transition hover:bg-[#183B56]/10"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              Guided Demo
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="mx-auto flex max-w-[1360px] gap-1 overflow-x-auto px-4 sm:px-6">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium whitespace-nowrap transition ${
                  active
                    ? "border-[#183B56] text-[#183B56]"
                    : "border-transparent text-[#64748B] hover:text-[#17212B]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {activeTab === "overview" && !judgeMode ? (
        <main>
          {loadError && (
            <div className="mx-auto max-w-[1360px] px-4 pt-4 sm:px-6">
              <div className="rounded-lg border border-[#B91C1C]/25 bg-[#B91C1C]/5 px-4 py-3 text-xs text-[#B91C1C]">
                {loadError}
              </div>
            </div>
          )}
          <OverviewScreen
            manifest={manifest}
            onUploadPdf={uploadLivePdf}
            onSelectSample={(cid) => {
              setSelectedCaseId(cid);
              setActivePage(1);
              setSelectedField(null);
              setActiveTab("summary");
            }}
            apiOnline={apiOnline}
            apiBusy={apiBusy}
          />
        </main>
      ) : (
        <main className="mx-auto max-w-[1360px] p-4 sm:p-6">
        {judgeMode && (
          <JudgeModeBar
            stepIndex={judgeStep}
            onStepChange={applyJudgeStep}
            onClose={() => setJudgeMode(false)}
            onLaunchChallenge={(cid) => {
              setSelectedCaseId(cid);
              setActiveTab("summary");
              setActivePage(1);
              setSelectedField(null);
            }}
            onUploadPdf={uploadLivePdf}
            apiOnline={apiOnline}
          />
        )}

        {loadError && (
          <div className="mb-4 rounded-lg border border-[#B91C1C]/25 bg-[#B91C1C]/5 px-4 py-3 text-xs text-[#B91C1C]">
            {loadError}
          </div>
        )}

        {activeTab === "overview" ? (
          <OverviewScreen
            manifest={manifest}
            onUploadPdf={uploadLivePdf}
            onSelectSample={(cid) => {
              setSelectedCaseId(cid);
              setActivePage(1);
              setSelectedField(null);
              setActiveTab("summary");
            }}
            apiOnline={apiOnline}
            apiBusy={apiBusy}
          />
        ) : activeTab === "eval" ? (
          <EvaluationScreen
            evaluation={evaluation}
            onImportEvaluation={setEvaluation}
            onImportRun={(run) =>
              setImportedRuns((prev) => [
                ...prev.filter(
                  (p) => !(p.case_id === run.case_id && (p.system ?? "satya") === (run.system ?? "satya"))
                ),
                run,
              ])
            }
            importedRuns={importedRuns}
          />
        ) : !activeCase ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center text-xs text-[#64748B]">
            Loading tender bundle...
          </div>
        ) : activeTab === "summary" ? (
          <TenderSummaryScreen
            activeCase={activeCase}
            importedRun={satyaRun}
            onInspectEvidence={(field, page) => {
              setSelectedField(field);
              setActivePage(page);
              setActiveTab("review");
            }}
            onRunLiveAudit={runLiveAudit}
            apiOnline={apiOnline}
            apiBusy={apiBusy}
          />
        ) : activeTab === "review" ? (
          <InvestigationScreen
            activeCase={activeCase}
            importedRun={satyaRun}
            activePage={activePage}
            onPageChange={setActivePage}
            selectedField={selectedField}
            onSelectField={setSelectedField}
          />
        ) : activeTab === "impact" ? (
          <BidderTwinPanel
            profile={bidderProfile}
            onChangeProfile={setBidderProfile}
            originalReqs={activeCase.original_requirements}
            currentReqs={currentReqs}
          />
        ) : activeTab === "checklist" ? (
          <ActionChecklistScreen
            activeCase={activeCase}
            importedRun={satyaRun}
            bidderProfile={bidderProfile}
            consequenceBundle={consequenceBundle}
            changes={changes}
            conflicts={conflicts}
            missing={missing}
            currentReqs={currentReqs}
            history={taskHistory}
            onToggleTask={toggleTask}
            onTriggerShockwave={triggerShockwave}
            onJumpToEvidence={(field, page) => {
              setSelectedField(field);
              setActivePage(page);
              setActiveTab("review");
            }}
          />
        ) : (
          <ImpactMapScreen
            activeCase={activeCase}
            importedRun={satyaRun}
            onJumpToEvidence={(field, page) => {
              setSelectedField(field);
              setActivePage(page);
              setActiveTab("review");
            }}
          />
        )}
        </main>
      )}
    </div>
  );
}
