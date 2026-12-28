import React, { useMemo, useState } from "react";
import { Background, Controls, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { ChangeRecord, GroundTruthCase, ImportedRunResult } from "../types/satya";
import { deriveImpactText, FIELD_LABELS } from "../utils/satyaData";

interface Props {
  activeCase: GroundTruthCase;
  importedRun?: ImportedRunResult | null;
  onJumpToEvidence: (field: string, page: number) => void;
}

export function ImpactMapScreen({ activeCase, importedRun, onJumpToEvidence }: Props) {
  const changes: ChangeRecord[] = importedRun
    ? importedRun.confirmed_amendments
    : activeCase.expected_changes;

  const [selectedChange, setSelectedChange] = useState<ChangeRecord | null>(changes[0] ?? null);

  const { nodes, edges } = useMemo(() => {
    const n: Node[] = [];
    const e: Edge[] = [];
    if (changes.length === 0) {
      n.push({
        id: "empty",
        position: { x: 180, y: 80 },
        data: { label: "No confirmed field amendments to map for this tender." },
        style: {
          background: "#FFFFFF",
          color: "#64748B",
          border: "1px solid #E2E8F0",
          borderRadius: 8,
          padding: 12,
          width: 340,
          fontSize: 12,
        },
      });
      return { nodes: n, edges: e };
    }

    changes.forEach((ch, idx) => {
      const y = idx * 120 + 20;
      const { impact, action } = deriveImpactText(ch);
      const docId = `doc-${idx}`;
      const reqId = `req-${idx}`;
      const impId = `imp-${idx}`;
      const actId = `act-${idx}`;

      const baseStyle = {
        background: "#FFFFFF",
        color: "#17212B",
        border: "1px solid #E2E8F0",
        borderRadius: 8,
        padding: 10,
        fontSize: 11,
        width: 205,
      };

      n.push(
        {
          id: docId,
          position: { x: 10, y },
          data: { label: `Corrigendum (Page ${ch.amendment_page ?? "?"})` },
          style: { ...baseStyle, borderColor: "#183B56", fontWeight: 600 },
        },
        {
          id: reqId,
          position: { x: 250, y },
          data: { label: `${FIELD_LABELS[ch.field_name] ?? ch.field_name}: ${ch.revised_value ?? "Updated"}` },
          style: baseStyle,
        },
        {
          id: impId,
          position: { x: 490, y },
          data: { label: impact },
          style: baseStyle,
        },
        {
          id: actId,
          position: { x: 730, y },
          data: { label: action },
          style: { ...baseStyle, borderColor: "#15803D" },
        }
      );

      e.push(
        { id: `e1-${idx}`, source: docId, target: reqId, style: { stroke: "#183B56" } },
        { id: `e2-${idx}`, source: reqId, target: impId, style: { stroke: "#94A3B8" } },
        { id: `e3-${idx}`, source: impId, target: actId, style: { stroke: "#15803D" } }
      );
    });

    return { nodes: n, edges: e };
  }, [changes]);

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#17212B]">Amendment Impact Map</h1>
          <p className="text-xs text-[#64748B]">
            Document amendment → Requirement change → Business consequence → Preparation task
          </p>
        </div>
        {selectedChange && (
          <button
            type="button"
            onClick={() =>
              onJumpToEvidence(selectedChange.field_name, selectedChange.amendment_page ?? 1)
            }
            className="rounded-lg bg-[#183B56] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#122D42]"
          >
            Inspect supporting page (Page {selectedChange.amendment_page ?? 1})
          </button>
        )}
      </div>

      <div className="h-[460px] w-full rounded-lg border border-[#E2E8F0] bg-[#FAFAF9]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          fitView
          onNodeClick={(_, node) => {
            const idxMatch = node.id.match(/-(\d+)$/);
            if (idxMatch) {
              const idx = Number(idxMatch[1]);
              if (changes[idx]) setSelectedChange(changes[idx]);
            }
          }}
        >
          <Background color="#E2E8F0" gap={20} />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}
