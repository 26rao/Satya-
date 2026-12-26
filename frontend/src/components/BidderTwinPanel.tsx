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

const KIND_STYLE: Record<TwinFindingKind, { label: string; cls: string; Icon: React.ComponentType<{ className?: string }> }> = {
  REQUIREMENT_INCREASE: {
    label: "REQ INCREASE",
    cls: "border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#2DD4BF]",
    Icon: TrendingUp,
  },
  FUNDING_SHORTFALL: {
    label: "SHORTFALL",
    cls: "border-[#FB7185]/40 bg-[#FB7185]/10 text-[#FB7185]",
    Icon: XCircle,
  },
  MISSING_DOCUMENTATION: {
    label: "MISSING DOC",
    cls: "border-[#FBBF24]/40 bg-[#FBBF24]/10 text-[#FBBF24]",
    Icon: AlertTriangle,
  },
  UNRESOLVED: {
    label: "UNRESOLVED",
    cls: "border-[#FBBF24]/40 bg-[#FBBF24]/10 text-[#FBBF24]",
    Icon: HelpCircle,
  },
  COMPATIBLE: {
    label: "COMPATIBLE",
    cls: "border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]",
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
    <div className="rounded-lg border border-[#263244] bg-[#111827] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Building2 className="h-4 w-4 text-[#2DD4BF]" />
            Bidder Digital Twin (Optional Fictional Profile)
          </h2>
          <p className="text-xs text-slate-400">
            Compares confirmed current tender requirements against bidder capacity. Advisory only —
            does not certify legal eligibility.
          </p>
        </div>

        <select
          aria-label="Bidder preset"
          value={profile.name}
          onChange={(e) => {
            const preset = FICTIONAL_BIDDER_PRESETS.find((p) => p.name === e.target.value);
            if (preset) onChangeProfile(preset);
          }}
          className="rounded-md border border-[#263244] bg-[#090D14] px-2.5 py-1.5 text-xs text-slate-200"
        >
          {FICTIONAL_BIDDER_PRESETS.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
        <label className="space-y-1">
          <span className="text-slate-400">Annual Turnover (INR)</span>
          <input
            type="number"
            value={profile.annualTurnoverInr}
            onChange={(e) =>
              onChangeProfile({ ...profile, annualTurnoverInr: Number(e.target.value) || 0 })
            }
            className="w-full rounded border border-[#263244] bg-[#090D14] px-2.5 py-1.5 font-mono text-slate-200"
          />
        </label>
        <label className="space-y-1">
          <span className="text-slate-400">Available EMD Budget (INR)</span>
          <input
            type="number"
            value={profile.availableEmdBudgetInr}
            onChange={(e) =>
              onChangeProfile({ ...profile, availableEmdBudgetInr: Number(e.target.value) || 0 })
            }
            className="w-full rounded border border-[#263244] bg-[#090D14] px-2.5 py-1.5 font-mono text-slate-200"
          />
        </label>
        <label className="space-y-1">
          <span className="text-slate-400">Similar Projects</span>
          <input
            type="number"
            value={profile.completedProjects}
            onChange={(e) =>
              onChangeProfile({ ...profile, completedProjects: Number(e.target.value) || 0 })
            }
            className="w-full rounded border border-[#263244] bg-[#090D14] px-2.5 py-1.5 font-mono text-slate-200"
          />
        </label>
        <label className="space-y-1">
          <span className="text-slate-400">Experience (Years)</span>
          <input
            type="number"
            value={profile.experienceYears}
            onChange={(e) =>
              onChangeProfile({ ...profile, experienceYears: Number(e.target.value) || 0 })
            }
            className="w-full rounded border border-[#263244] bg-[#090D14] px-2.5 py-1.5 font-mono text-slate-200"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {findings.map((f, idx) => {
          const st = KIND_STYLE[f.kind];
          const Icon = st.Icon;
          return (
            <div
              key={`${f.field}-${idx}`}
              className={`flex items-start gap-2.5 rounded-md border px-3 py-2 text-xs ${st.cls}`}
            >
              <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider">
                  {st.label}
                </span>
                <p className="mt-0.5 text-slate-200">{f.summary}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
