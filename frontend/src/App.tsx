import React, { useEffect, useState } from "react";
import { BarChart3, FileSearch, FlaskConical, Network, PlayCircle, ShieldCheck } from "lucide-react";
import { EvaluationScreen } from "./components/EvaluationScreen";
import { EvidenceLabScreen } from "./components/EvidenceLabScreen";
import { ImpactMapScreen } from "./components/ImpactMapScreen";
import { InvestigationScreen } from "./components/InvestigationScreen";
import { JUDGE_STEPS, JudgeModeBar } from "./components/JudgeModeBar";
import type {
  CaseManifestEntry,
  EvaluationSummary,
  GroundTruthCase,
  ImportedRunResult,
} from "./types/satya";
import { fetchGroundTruth, fetchManifest } from "./utils/satyaData";

type TabId = "investigate" | "impact" | "lab" | "eval";

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "investigate", label: "Tender Investigation", icon: FileSearch },
  { id: "impact", label: "Change Impact Map", icon: Network },
  { id: "lab", label: "Evidence Lab", icon: FlaskConical },
  { id: "eval", label: "Evaluation", icon: BarChart3 },
];

export default function App() {
  const [manifest, setManifest] = useState<CaseManifestEntry[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>("DEV-03");
  const [activeCase, setActiveCase] = useState<GroundTruthCase | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("investigate");
  const [activePage, setActivePage] = useState<number>(1);
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [judgeMode, setJudgeMode] = useState<boolean>(false);
  const [judgeStep, setJudgeStep] = useState<number>(0);

  const [evaluation, setEvaluation] = useState<EvaluationSummary | null>(null);
  const [importedRuns, setImportedRuns] = useState<ImportedRunResult[]>([]);
  const [apiOnline, setApiOnline] = useState<boolean>(false);
  const [apiBusy, setApiBusy] = useState<boolean>(false);

  const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "http://127.0.0.1:8000";

  useEffect(() => {
    fetch(`${apiBase}/api/health`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setApiOnline(Boolean(d?.patram_configured)))
      .catch(() => setApiOnline(false));
  }, [apiBase]);

  const runLiveAudit = async () => {
    if (!selectedCaseId || apiBusy) return;
    setApiBusy(true);
    setLoadError(null);
    try {
      const res = await fetch(`${apiBase}/api/audit/case/${selectedCaseId}`, {
        method: "POST",
      });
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

  useEffect(() => {
    fetchManifest()
      .then((cases) => {
        setManifest(cases);
        if (cases.length > 0 && !cases.some((c) => c.case_id === selectedCaseId)) {
          setSelectedCaseId(cases[0].case_id);
        }
      })
      .catch((err) => setLoadError(err instanceof Error ? err.message : "Failed to load manifest"));
  }, []);

  useEffect(() => {
    if (!selectedCaseId) return;
    fetchGroundTruth(selectedCaseId)
      .then((gt) => {
        setActiveCase(gt);
        setLoadError(null);
      })
      .catch((err) => setLoadError(err instanceof Error ? err.message : "Failed to load case"));
  }, [selectedCaseId]);

  const uploadLivePdf = async (file: File) => {
    setApiBusy(true);
    setLoadError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${apiBase}/api/audit/upload`, {
        method: "POST",
        body: form,
      });
      if (!res.ok) throw new Error(`Upload audit failed (${res.status})`);
      const run = (await res.json()) as ImportedRunResult;
      setImportedRuns((prev) => [
        ...prev.filter((p) => !(p.case_id === run.case_id && p.system !== "baseline")),
        run,
      ]);
      setActiveTab("investigate");
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Upload audit failed");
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

  const satyaRun =
    importedRuns.find((r) => r.case_id === selectedCaseId && r.system !== "baseline") ?? null;
  const baselineRun =
    importedRuns.find((r) => r.case_id === selectedCaseId && r.system === "baseline") ?? null;

  return (
    <div className="min-h-screen bg-[#090D14] text-[#F1F5F9]">
      {/* Top Bar */}
      <header className="border-b border-[#263244] bg-[#111827]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#2DD4BF]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight">SATYA</span>
                <span className="rounded border border-[#263244] bg-[#090D14] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  PATRAM 1.5 WORKSPACE
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Every amendment understood. Every bid requirement accounted for.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="case-select" className="sr-only">
              Select Tender Case
            </label>
            <select
              id="case-select"
              value={selectedCaseId}
              onChange={(e) => {
                setSelectedCaseId(e.target.value);
                setActivePage(1);
                setSelectedField(null);
              }}
              className="rounded-md border border-[#263244] bg-[#090D14] px-2.5 py-1.5 text-xs text-slate-200 focus:border-[#2DD4BF] focus:outline-none"
            >
              {manifest.map((c) => (
                <option key={c.case_id} value={c.case_id}>
                  [{c.split.toUpperCase()}] {c.case_id} — {c.title}
                </option>
              ))}
            </select>

            {apiOnline && (
              <button
                type="button"
                onClick={runLiveAudit}
                disabled={apiBusy}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#34D399]/40 bg-[#34D399]/15 px-3 py-1.5 text-xs font-medium text-[#34D399] hover:bg-[#34D399]/25 disabled:opacity-50"
              >
                {apiBusy ? "Auditing via Patram 1.5..." : "Run Live Patram 1.5 Audit"}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setJudgeMode(true);
                applyJudgeStep(0);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2DD4BF]/40 bg-[#2DD4BF]/15 px-3 py-1.5 text-xs font-medium text-[#2DD4BF] hover:bg-[#2DD4BF]/25"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              Judge Mode
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-4">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-medium whitespace-nowrap transition ${
                  active
                    ? "border-[#2DD4BF] text-[#2DD4BF]"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] p-4">
        {judgeMode && (
          <JudgeModeBar
            stepIndex={judgeStep}
            onStepChange={applyJudgeStep}
            onClose={() => setJudgeMode(false)}
            onLaunchChallenge={(cid) => {
              setSelectedCaseId(cid);
              setActiveTab("investigate");
              setActivePage(1);
              setSelectedField(null);
            }}
            onUploadPdf={uploadLivePdf}
            apiOnline={apiOnline}
          />
        )}

        {loadError && (
          <div className="mb-4 rounded-md border border-[#FB7185]/40 bg-[#FB7185]/10 px-4 py-3 text-xs text-[#FB7185]">
            {loadError}
          </div>
        )}

        {activeTab === "eval" ? (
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
          <div className="rounded-lg border border-[#263244] bg-[#111827] p-8 text-center text-xs text-slate-400">
            Loading SATYABENCH tender bundle...
          </div>
        ) : activeTab === "investigate" ? (
          <InvestigationScreen
            activeCase={activeCase}
            importedRun={satyaRun}
            activePage={activePage}
            onPageChange={setActivePage}
            selectedField={selectedField}
            onSelectField={setSelectedField}
          />
        ) : activeTab === "impact" ? (
          <ImpactMapScreen
            activeCase={activeCase}
            importedRun={satyaRun}
            onJumpToEvidence={(field, page) => {
              setSelectedField(field);
              setActivePage(page);
              setActiveTab("investigate");
            }}
          />
        ) : (
          <EvidenceLabScreen
            manifest={manifest}
            activeCase={activeCase}
            onSelectCase={(cid) => {
              setSelectedCaseId(cid);
              setActivePage(1);
            }}
            satyaRun={satyaRun}
            baselineRun={baselineRun}
          />
        )}
      </main>
    </div>
  );
}
