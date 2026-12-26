export interface BidderProfile {
  name: string;
  annualTurnoverInr: number;
  availableEmdBudgetInr: number;
  completedProjects: number;
  experienceYears: number;
  certificates: string[];
}

export const FICTIONAL_BIDDER_PRESETS: BidderProfile[] = [
  {
    name: "Sahyadri MSME Engineering (Fictional)",
    annualTurnoverInr: 4_000_000, // Rs. 40 Lakhs
    availableEmdBudgetInr: 60_000, // Rs. 60,000
    completedProjects: 2,
    experienceYears: 5,
    certificates: [
      "PAN Card",
      "GST Registration Certificate",
      "Audited Balance Sheets (3 yrs)",
      "Signed Tender Acceptance Letter",
      "Class-B Electrical / Civil Contractor Registration",
    ],
  },
  {
    name: "Deccan Infrastructure & MedTech LLP (Fictional)",
    annualTurnoverInr: 8_500_000, // Rs. 85 Lakhs
    availableEmdBudgetInr: 150_000, // Rs. 1.5 Lakhs
    completedProjects: 4,
    experienceYears: 7,
    certificates: [
      "PAN Card",
      "GST Registration Certificate",
      "Audited Balance Sheets (3 yrs)",
      "Signed Tender Acceptance Letter",
      "ISO 13485 Medical Device Quality Certificate",
    ],
  },
];

export type TwinFindingKind =
  | "REQUIREMENT_INCREASE"
  | "FUNDING_SHORTFALL"
  | "COMPATIBLE"
  | "MISSING_DOCUMENTATION"
  | "UNRESOLVED";

export interface TwinFinding {
  field: string;
  kind: TwinFindingKind;
  summary: string;
}

export function parseInrAmount(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const text = raw.toLowerCase().replace(/,/g, "");
  const m = text.match(/(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*(crore|cr|lakh|lakhs|lac|k)?/);
  if (!m) return null;
  const num = parseFloat(m[1]);
  const unit = m[2] ?? "";
  const mult =
    unit === "crore" || unit === "cr"
      ? 10_000_000
      : unit === "lakh" || unit === "lakhs" || unit === "lac"
        ? 100_000
        : unit === "k"
          ? 1_000
          : 1;
  return Math.round(num * mult);
}

export function evaluateBidderTwin(
  profile: BidderProfile,
  originalReqs: Record<string, string | null>,
  currentReqs: Record<string, string | null>
): TwinFinding[] {
  const findings: TwinFinding[] = [];

  // 1. EMD check
  const origEmd = parseInrAmount(originalReqs.emd_amount);
  const currEmd = parseInrAmount(currentReqs.emd_amount);
  if (currentReqs.emd_amount === null) {
    findings.push({
      field: "emd_amount",
      kind: "UNRESOLVED",
      summary: "Effective EMD is unresolved or missing; cannot verify funding sufficiency.",
    });
  } else if (currEmd !== null) {
    if (origEmd !== null && currEmd > origEmd) {
      findings.push({
        field: "emd_amount",
        kind: "REQUIREMENT_INCREASE",
        summary: `EMD increased by ₹${(currEmd - origEmd).toLocaleString("en-IN")} (₹${origEmd.toLocaleString("en-IN")} → ₹${currEmd.toLocaleString("en-IN")}).`,
      });
    }
    if (currEmd > profile.availableEmdBudgetInr) {
      findings.push({
        field: "emd_amount",
        kind: "FUNDING_SHORTFALL",
        summary: `Bidder EMD shortfall of ₹${(currEmd - profile.availableEmdBudgetInr).toLocaleString("en-IN")} (Budget: ₹${profile.availableEmdBudgetInr.toLocaleString("en-IN")} vs Required: ₹${currEmd.toLocaleString("en-IN")}).`,
      });
    } else {
      findings.push({
        field: "emd_amount",
        kind: "COMPATIBLE",
        summary: `EMD budget (₹${profile.availableEmdBudgetInr.toLocaleString("en-IN")}) covers required ₹${currEmd.toLocaleString("en-IN")}.`,
      });
    }
  }

  // 2. Turnover check
  const currTurn = parseInrAmount(currentReqs.minimum_turnover);
  if (currentReqs.minimum_turnover === null) {
    findings.push({
      field: "minimum_turnover",
      kind: "UNRESOLVED",
      summary: "Minimum annual turnover requirement is unresolved.",
    });
  } else if (currTurn !== null) {
    if (profile.annualTurnoverInr >= currTurn) {
      findings.push({
        field: "minimum_turnover",
        kind: "COMPATIBLE",
        summary: `Annual turnover (₹${profile.annualTurnoverInr.toLocaleString("en-IN")}) meets threshold (₹${currTurn.toLocaleString("en-IN")}).`,
      });
    } else {
      findings.push({
        field: "minimum_turnover",
        kind: "FUNDING_SHORTFALL",
        summary: `Turnover shortfall of ₹${(currTurn - profile.annualTurnoverInr).toLocaleString("en-IN")} against revised requirement.`,
      });
    }
  }

  // 3. Experience projects check
  const projMatch = currentReqs.experience_requirement?.match(/(\d+)\s+similar/i);
  if (projMatch) {
    const reqProj = Number(projMatch[1]);
    if (profile.completedProjects >= reqProj) {
      findings.push({
        field: "experience_requirement",
        kind: "COMPATIBLE",
        summary: `Completed projects (${profile.completedProjects}) meets minimum (${reqProj}).`,
      });
    } else {
      findings.push({
        field: "experience_requirement",
        kind: "FUNDING_SHORTFALL",
        summary: `Project count (${profile.completedProjects}) is below required ${reqProj} similar works.`,
      });
    }
  }

  // 4. Required documents check
  if (currentReqs.required_documents) {
    const reqDocs = currentReqs.required_documents
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const bidderCertsLower = profile.certificates.map((c) => c.toLowerCase());
    const missingDocs = reqDocs.filter(
      (doc) => !bidderCertsLower.some((bc) => bc.includes(doc.toLowerCase()) || doc.toLowerCase().includes(bc))
    );
    if (missingDocs.length > 0) {
      findings.push({
        field: "required_documents",
        kind: "MISSING_DOCUMENTATION",
        summary: `Missing certificates in bidder profile: ${missingDocs.join(", ")}.`,
      });
    } else {
      findings.push({
        field: "required_documents",
        kind: "COMPATIBLE",
        summary: "All listed mandatory documents are present in bidder profile.",
      });
    }
  }

  return findings;
}
