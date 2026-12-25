"""Validate BharatGen Playground v2 workflow JSON structure, references, and routing."""

from __future__ import annotations

import json
from pathlib import Path
import re
import sys

ALLOWED_BLOCK_TYPES = {"document", "extract", "check", "review"}
ALLOWED_OPS = {"present", "equals", "not_equals", "same_as", "after", "at_most", "valid", "sum_of"}
ALLOWED_KINDS = {"str", "date", "code", "money", "num"}


def validate_workflow(path: Path) -> list[str]:
    errors: list[str] = []
    data = json.loads(path.read_text(encoding="utf-8"))

    if data.get("version") != 2:
        errors.append(f"Expected version 2, got {data.get('version')}")
    if not isinstance(data.get("blocks"), list) or not data["blocks"]:
        errors.append("Missing or empty blocks array")
        return errors

    blocks = data["blocks"]
    ids = [b.get("id") for b in blocks]
    if len(ids) != len(set(ids)):
        errors.append("Duplicate block IDs found")

    block_map = {b["id"]: b for b in blocks if "id" in b}
    declared_outputs: dict[str, set[str]] = {}

    for b in blocks:
        bid = b.get("id", "<missing>")
        btype = b.get("type")
        if btype not in ALLOWED_BLOCK_TYPES:
            errors.append(f"Block {bid}: unsupported type {btype}")
        for dep in b.get("after", []):
            if dep not in block_map:
                errors.append(f"Block {bid}: unknown 'after' dependency '{dep}'")

        if btype == "extract":
            if b.get("doc") not in block_map:
                errors.append(f"Block {bid}: unknown doc '{b.get('doc')}'")
            keys = set()
            for f in b.get("fields", []):
                if f.get("kind") not in ALLOWED_KINDS:
                    errors.append(f"Block {bid} field {f.get('key')}: invalid kind {f.get('kind')}")
                keys.add(f["key"])
            for t in b.get("tables", []):
                keys.add(t["key"])
            declared_outputs[bid] = keys
        elif btype == "check":
            keys = set()
            for r in b.get("rules", []):
                if r.get("op") not in ALLOWED_OPS:
                    errors.append(f"Block {bid} rule {r.get('id')}: unsupported op {r.get('op')}")
                if r.get("key"):
                    keys.add(r["key"])
            declared_outputs[bid] = keys
        elif btype == "review":
            declared_outputs[bid] = {"outcome"}

    # Validate cross-block references in rules and when clauses
    ref_pattern = re.compile(r"\b([ecrd]\d+)\.([a-zA-Z0-9_]+)")
    for b in blocks:
        bid = b["id"]
        if b["type"] == "check":
            for r in b.get("rules", []):
                for text_field in (r.get("field", ""), r.get("other", ""), r.get("calc", "")):
                    for ref_b, ref_k in ref_pattern.findall(text_field or ""):
                        if ref_b not in declared_outputs or ref_k not in declared_outputs[ref_b]:
                            errors.append(f"Block {bid} rule {r.get('id')}: unresolved ref {ref_b}.{ref_k}")
        when = b.get("when")
        if isinstance(when, dict):
            for item in when.get("items", []):
                rb, rf = item.get("block"), item.get("field")
                if rb not in declared_outputs or rf not in declared_outputs[rb]:
                    errors.append(f"Block {bid} when: unresolved ref {rb}.{rf}")
                if item.get("op") not in ALLOWED_OPS:
                    errors.append(f"Block {bid} when: unsupported op {item.get('op')}")

    return errors


if __name__ == "__main__":
    wf_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "workflow" / "satya-workflow.json"
    errs = validate_workflow(wf_path)
    if errs:
        print("VALIDATION FAILED:")
        for e in errs:
            print(" -", e)
        sys.exit(1)
    print(f"OK: {wf_path} is valid (version 2, all block IDs, ops, and cross-block refs verified).")
