import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import App from "../App";
import { validateImportedRun } from "../utils/satyaData";
import { applyAmendmentShockwave, type ShockwaveTask } from "../utils/shockwave";
import { evaluateBidderTwin, FICTIONAL_BIDDER_PRESETS } from "../utils/bidderTwin";
import { computeTenderConsequences } from "../utils/consequenceEngine";

const mockManifest = {
  cases: [
    {
      case_id: "DEV-03",
      split: "development",
      category: "sequential_partial_amendments",
      title: "Sequential amendments preserving prior deadline change",
      tender_reference: "NJVA/2026/W-204",
      expected_decision: "RESOLVED",
      bundle_pdf: "data/development/DEV-03/DEV-03_bundle.pdf",
      document_files: [],
      total_pages: 3,
      ground_truth_file: "data/ground_truth/DEV-03.json",
    },
  ],
};

const mockCase = {
  case_id: "DEV-03",
  split: "development",
  category: "sequential_partial_amendments",
  title: "Sequential amendments preserving prior deadline change",
  tender_reference: "NJVA/2026/W-204",
  expected_decision: "RESOLVED",
  bundle_pdf: "data/development/DEV-03/DEV-03_bundle.pdf",
  total_pages: 3,
  documents: ["01_original_tender.pdf", "02_corrigendum_1.pdf", "03_corrigendum_2.pdf"],
  original_requirements: {
    submission_deadline: "28 December 2026 at 15:00 hrs",
    emd_amount: "Rs. 50,000",
    minimum_turnover: "Rs. 25 Lakhs",
  },
  expected_current_requirements: {
    submission_deadline: "31 December 2026 at 15:00 hrs",
    emd_amount: "Rs. 75,000",
    minimum_turnover: "Rs. 25 Lakhs",
  },
  expected_changes: [
    {
      field_name: "emd_amount",
      category: "financial" as const,
      previous_value: "Rs. 50,000",
      revised_value: "Rs. 75,000",
      original_page: 1,
      amendment_page: 3,
      relationship: "SUPERSEDES" as const,
    },
  ],
  expected_conflicts: [],
  expected_missing: [],
};

describe("SATYA Frontend", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.includes("satyabench_manifest.json")) {
          return Promise.resolve({ ok: true, json: () => Promise.resolve(mockManifest) });
        }
        if (url.includes("DEV-03.json")) {
          return Promise.resolve({ ok: true, json: () => Promise.resolve(mockCase) });
        }
        return Promise.resolve({ ok: false, json: () => Promise.resolve({}) });
      })
    );
  });

  it("validates imported run JSON and rejects invalid payloads", () => {
    expect(() => validateImportedRun({})).toThrow("Missing required field: case_id");
    const valid = validateImportedRun({
      case_id: "DEV-03",
      overall_decision: "RESOLVED",
      provenance: "manual_playground_capture",
    });
    expect(valid.overall_decision).toBe("RESOLVED");
  });

  it("reopens invalidated tasks on Amendment Shockwave while preserving unaffected ones", () => {
    const tasks: ShockwaveTask[] = [
      {
        id: "t-emd",
        field_name: "emd_amount",
        group: "Financial preparation",
        title: "Prepare EMD",
        baselineValue: "Rs. 50,000",
        effectiveValue: "Rs. 75,000",
        status: "completed",
      },
      {
        id: "t-turn",
        field_name: "minimum_turnover",
        group: "Eligibility reassessment",
        title: "Verify Turnover",
        baselineValue: "Rs. 25 Lakhs",
        effectiveValue: "Rs. 25 Lakhs",
        status: "completed",
      },
    ];
    const res = applyAmendmentShockwave(
      tasks,
      { "t-emd": true, "t-turn": true },
      { "t-emd": "Rs. 50,000", "t-turn": "Rs. 25 Lakhs" },
      mockCase.expected_changes,
      [],
      []
    );
    expect(res.updatedTasks[0].status).toBe("reopened");
    expect(res.updatedTasks[1].status).toBe("completed");
  });

  it("detects Bidder Digital Twin EMD funding shortfall vs requirement increase", () => {
    const findings = evaluateBidderTwin(
      FICTIONAL_BIDDER_PRESETS[0],
      mockCase.original_requirements,
      mockCase.expected_current_requirements
    );
    expect(findings.some((f) => f.kind === "REQUIREMENT_INCREASE")).toBe(true);
    expect(findings.some((f) => f.kind === "FUNDING_SHORTFALL")).toBe(true);
  });

  it("quarantines unresolved amendments in Tender Consequence Engine", () => {
    const bundle = computeTenderConsequences({
      documents: ["01_original_tender.pdf", "02_corrigendum_1.pdf"],
      originalRequirements: mockCase.original_requirements,
      currentRequirements: mockCase.expected_current_requirements,
      changes: mockCase.expected_changes,
      conflicts: [{ field_name: "emd_amount", reason: "Conflicting same-day EMDs" }],
      missing: [],
      bidderProfile: FICTIONAL_BIDDER_PRESETS[0],
      tasks: [],
      completedMap: {},
      acknowledgedBaseline: {},
      shockwaveActive: true,
    });
    expect(bundle.confirmedRequirementChanges).toHaveLength(0);
    expect(bundle.quarantinedUnresolved).toHaveLength(1);
    expect(bundle.bidderCompatibility.some((f) => f.kind === "UNRESOLVED")).toBe(true);
  });

  it("renders Overview landing, switches to Tender Summary & Accuracy, and activates Guided Demo", async () => {
    render(<App />);
    expect(await screen.findByText("Never miss what changed.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Explore a sample audit/i }));
    expect(await screen.findByText(/Amended & flagged requirements/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Accuracy & Testing/i }));
    expect(screen.getByText(/API benchmarks and Native Playground runs are kept strictly separate/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Guided Demo/i }));
    expect(screen.getByText(/Guided Demo \(1\/8\)/i)).toBeInTheDocument();
  }, 15000);
});
