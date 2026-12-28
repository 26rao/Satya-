import React from "react";
import { AlertTriangle, Building2, CheckCircle2, HelpCircle, TrendingUp, XCircle } from "lucide-react";
import {
  evaluateBidderTwin,
  FICTIONAL_BIDDER_PRESETS,
  type BidderProfile,
  type TwinFindingKind,
} from "../utils/bidderTwin";

interface Props {
  profile: BidderProfile;
  onChangeProfile: (next: BidderProfile) => void;
  originalReqs: Record<string, string | null>;
  currentReqs: Record<string, string | null>;
}

const KIND_STYLE: Record<
  TwinFindingKind,
  { label: string; cls: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  REQUIREMENT_INCREASE: {
    label: "Requirement Increase",
    cls: "border-[#183B56]/25 bg-[#183B56]/5 text-[#183B56]",
    Icon: TrendingUp,
  },
  FUNDING_SHORTFALL: {
    label: "Actual Shortfall",
    cls: "border-[#B91C1C]/25 bg-[#B91C1C]/5 text-[#B91C1C]",
    Icon: XCircle,
  },
  MISSING_DOCUMENTATION: {
    label: "Missing Document",
    cls: "border-[#B45309]/25 bg-[#B45309]/5 text-[#B45309]",
    Icon: AlertTriangle,
  },
  UNRESOLVED: {
    label: "Unresolved Condition",
    cls: "border-[#B45309]/25 bg-[#B45309]/5 text-[#B45309]",
    Icon: HelpCircle,
  },
  COMPATIBLE: {
    label: "Compatible",
    cls: "border-[#15803D]/25 bg-[#15803D]/5 text-[#15803D]",
    Icon: CheckCircle2,
  },
};

export function BidderTwinPanel({
  profile,
  onChangeProfile,
  originalReqs,
  currentReqs,
}: Props) {
  const findings = evaluateBidderTwin(profile, originalReqs, currentReqs);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 satya-surface space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-semibold text-[#17212B]">
              <Building2 className="h-5 w-5 text-[#183B56]" />
              My Business Profile
            </h1>
            <p className="mt-1 text-xs text-[#64748B]">
              Enter your business capacity to see how confirmed tender amendments affect your bid.
              Advisory check only — does not certify legal eligibility.
            </p>
          </div>

          <select
            aria-label="Sample business profile"
            value={profile.name}
            onChange={(e) => {
              const preset = FICTIONAL_BIDDER_PRESETS.find((p) => p.name === e.target.value);
              if (preset) onChangeProfile(preset);
            }}
            className="rounded-lg border border-[#E2E8F0] bg-[#FAFAF9] px-3 py-2 text-xs font-medium text-[#17212B]"
          >
            {FICTIONAL_BIDDER_PRESETS.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4 text-xs">
          <label className="space-y-1.5">
            <span className="font-medium text-[#17212B]">Available EMD Budget (INR)</span>
            <input
              type="number"
              value={profile.availableEmdBudgetInr}
              onChange={(e) =>
                onChangeProfile({ ...profile, availableEmdBudgetInr: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 font-mono text-[#17212B] focus:border-[#183B56] focus:outline-none"
            />
          </label>
          <label className="space-y-1.5">
            <span className="font-medium text-[#17212B]">Annual Turnover (INR)</span>
            <input
              type="number"
              value={profile.annualTurnoverInr}
              onChange={(e) =>
                onChangeProfile({ ...profile, annualTurnoverInr: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 font-mono text-[#17212B] focus:border-[#183B56] focus:outline-none"
            />
          </label>
          <label className="space-y-1.5">
            <span className="font-medium text-[#17212B]">Relevant Experience (Years)</span>
            <input
              type="number"
              value={profile.experienceYears}
              onChange={(e) =>
                onChangeProfile({ ...profile, experienceYears: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 font-mono text-[#17212B] focus:border-[#183B56] focus:outline-none"
            />
          </label>
          <label className="space-y-1.5">
            <span className="font-medium text-[#17212B]">Completed Similar Projects</span>
            <input
              type="number"
              value={profile.completedProjects}
              onChange={(e) =>
                onChangeProfile({ ...profile, completedProjects: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 font-mono text-[#17212B] focus:border-[#183B56] focus:outline-none"
            />
          </label>
        </div>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[#17212B]">Available Certificates (comma-separated)</span>
          <input
            type="text"
            value={profile.certificates.join(", ")}
            onChange={(e) =>
              onChangeProfile({
                ...profile,
                certificates: e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-[#17212B] focus:border-[#183B56] focus:outline-none"
          />
        </label>
      </section>

      <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs space-y-3">
        <h2 className="text-sm font-semibold text-[#17212B]">Business Consequences</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {findings.map((f, idx) => {
            const st = KIND_STYLE[f.kind];
            const Icon = st.Icon;
            return (
              <div
                key={`${f.field}-${idx}`}
                className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-xs ${st.cls}`}
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-semibold">{st.label}</div>
                  <p className="mt-0.5 text-[#17212B]">{f.summary}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
