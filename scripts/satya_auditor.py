"""SATYA Auditor: Patram 1.5 multimodal document reading + deterministic Python resolution."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import sys
import time
from typing import Any, Optional

sys.path.insert(0, str(Path(__file__).resolve().parent))
from patram_client import chat_images  # noqa: E402
from pdf_render import render_pdf_pages_png  # noqa: E402
from satya_schema import (  # noqa: E402
    EvidenceEdge,
    EvidenceNode,
    TemporalEvidenceGraph,
    map_change_to_impact,
    normalize_currency,
    normalize_date,
)

ROOT = Path(__file__).resolve().parent.parent

ORIGINAL_PROMPT = """Read this Original Tender (Page 1) and return ONLY valid JSON with these exact keys (use null if not specified or marked [NOT SPECIFIED]):
{
  "tender_reference": string|null,
  "issue_date": string|null,
  "submission_deadline": string|null,
  "bid_opening_date": string|null,
  "emd_amount": string|null,
  "performance_security": string|null,
  "minimum_turnover": string|null,
  "experience_requirement": string|null,
  "technical_eligibility": string|null,
  "required_documents": string|null,
  "submission_method": string|null
}"""

CORRIGENDA_PROMPT = """You are reading {num_pages} subsequent document page(s) from a tender bundle (starting at bundle page 2).
For EACH page in order (bundle page 2, 3, ...), extract ALL requirement claims stated on that page—EVEN IF words like "revised", "amended", or "changed" do not appear (e.g. "EMD shall be Rs. 80,000").
Return ONLY a valid JSON array with one object per page:
[
  {{
    "bundle_page": <int starting at 2>,
    "document_type": <"Corrigendum" | "Addendum" | "Clarification" | "Other">,
    "tender_reference": <string or null>,
    "document_date": <issue/publication date of this page as printed, or null>,
    "referenced_missing_doc": <string like "Corrigendum-1" if text says to refer to an earlier corrigendum not included here, else null>,
    "preserves_other_conditions": <true or false>,
    "claims": [
      {{
        "field_name": <one of: submission_deadline, bid_opening_date, emd_amount, performance_security, minimum_turnover, experience_requirement, technical_eligibility, required_documents, submission_method>,
        "stated_value": <the requirement value stated on this page, or null>,
        "previous_value": <prior value if mentioned on this page, else null>,
        "quote": <short verbatim quote from this page>,
        "is_ambiguous": <true if tentative/vague like "second week of..." or "to be notified", else false>,
        "is_obscured": <true if figure is obscured/illegible/redacted, else false>
      }}
    ]
  }}
]
Return ONLY the JSON array."""

BASELINE_PROMPT = """Read all pages of this tender bundle carefully. Identify the tender reference, any amendments/corrigenda, current effective requirements, conflicts, or missing information.
If amendments conflict, belong to another tender, are ambiguous, or referenced documents are missing, return "REVIEW REQUIRED" or "INCOMPLETE".
Return ONLY valid JSON matching this exact structure:
{
  "tender_reference": string|null,
  "overall_decision": "RESOLVED" | "REVIEW REQUIRED" | "INCOMPLETE",
  "current_requirements": {
    "submission_deadline": string|null,
    "bid_opening_date": string|null,
    "emd_amount": string|null,
    "performance_security": string|null,
    "minimum_turnover": string|null,
    "experience_requirement": string|null,
    "technical_eligibility": string|null,
    "required_documents": string|null,
    "submission_method": string|null
  },
  "confirmed_amendments": [
    {
      "field_name": "submission_deadline|bid_opening_date|emd_amount|performance_security|minimum_turnover|experience_requirement|technical_eligibility|required_documents|submission_method",
      "previous_value": string|null,
      "revised_value": string|null,
      "original_page": 1,
      "amendment_page": int,
      "supporting_quote": string,
      "recommended_action": string
    }
  ],
  "unresolved_conflicts": [{"field_name": string, "reason": string}],
  "missing_information": [{"field_name": string, "reason": string}]
}"""

FIELD_CATEGORY = {
    "submission_deadline": "deadline",
    "bid_opening_date": "deadline",
    "emd_amount": "financial",
    "performance_security": "financial",
    "minimum_turnover": "eligibility",
    "experience_requirement": "eligibility",
    "technical_eligibility": "eligibility",
    "required_documents": "documentation",
    "submission_method": "submission",
}


def _extract_json(text: str) -> Any:
    cleaned = text.strip()
    m = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if m:
        cleaned = m.group(1).strip()
    return json.loads(cleaned)


def _norm_ref(ref: Optional[str]) -> str:
    return re.sub(r"\s+", "", (ref or "").strip().upper())


def _same_semantic_value(field_name: str, a: Optional[str], b: Optional[str]) -> bool:
    if a is None or b is None:
        return a is None and b is None
    if field_name in ("submission_deadline", "bid_opening_date"):
        da, db = normalize_date(str(a)), normalize_date(str(b))
        if da and db:
            return da == db
    if field_name == "emd_amount":
        ca, cb = normalize_currency(str(a)), normalize_currency(str(b))
        if ca is not None and cb is not None:
            return ca == cb
    return re.sub(r"\s+", " ", str(a).strip().lower()) == re.sub(r"\s+", " ", str(b).strip().lower())


def resolve_tender_audit(
    orig: dict[str, Any],
    corrigenda: list[dict[str, Any]],
    case_id: str = "CUSTOM",
    total_tokens: int = 0,
    elapsed_seconds: float = 0.0,
    model_calls: int = 1,
) -> dict[str, Any]:
    """Deterministic Python field-level amendment resolution, conflict detection, and impact mapping."""
    base_ref = orig.get("tender_reference")
    base_ref_norm = _norm_ref(base_ref)
    req_keys = list(FIELD_CATEGORY.keys())

    original_requirements = {k: orig.get(k) for k in req_keys}
    current_requirements = dict(original_requirements)
    confirmed_amendments: list[dict[str, Any]] = []
    unresolved_conflicts: list[dict[str, str]] = []
    missing_information: list[dict[str, str]] = []

    graph = TemporalEvidenceGraph()
    for k, val in original_requirements.items():
        if val is not None and str(val).strip() != "":
            graph.add_node(EvidenceNode(f"orig_{k}", "01_original_tender.pdf", 1, k, str(val), str(val), base_ref, 1))

    # Critical original fields check
    for crit in ("emd_amount", "submission_deadline"):
        val = original_requirements.get(crit)
        if val is None or str(val).strip() == "" or "NOT SPECIFIED" in str(val).upper():
            original_requirements[crit] = None
            current_requirements[crit] = None
            missing_information.append({
                "field_name": crit,
                "reason": f"Critical field '{crit}' is missing or marked not specified in Original Tender (Page 1).",
            })

    # Collect claims per field across applicable corrigenda
    field_claims: dict[str, list[dict[str, Any]]] = {}
    for idx, corr in enumerate(corrigenda):
        bpage = corr.get("bundle_page", idx + 2)
        cref = corr.get("tender_reference")
        if cref and base_ref_norm and _norm_ref(cref) != base_ref_norm:
            unresolved_conflicts.append({
                "field_name": "tender_reference",
                "reason": f"Corrigendum on page {bpage} references '{cref}' instead of '{base_ref}'.",
            })
            continue

        if corr.get("referenced_missing_doc"):
            missing_information.append({
                "field_name": str(corr["referenced_missing_doc"]),
                "reason": f"Page {bpage} references '{corr['referenced_missing_doc']}', which is missing from the bundle.",
            })

        claims = corr.get("claims") or []
        if not claims and not corr.get("referenced_missing_doc"):
            unresolved_conflicts.append({
                "field_name": "corrigendum_claims",
                "reason": f"Corrigendum on page {bpage} yielded no extractable requirement claims; manual review required.",
            })
            continue

        for cl in claims:
            fname = cl.get("field_name")
            if fname not in FIELD_CATEGORY:
                continue
            stated_val = cl.get("stated_value")
            if cl.get("is_obscured") or (stated_val and "OBSCURED" in str(stated_val).upper()):
                unresolved_conflicts.append({
                    "field_name": fname,
                    "reason": f"Stated value for '{fname}' on page {bpage} is obscured or illegible.",
                })
                current_requirements[fname] = None
                continue
            if cl.get("is_ambiguous") or (fname in ("submission_deadline", "bid_opening_date") and stated_val and normalize_date(str(stated_val)) is None):
                unresolved_conflicts.append({
                    "field_name": fname,
                    "reason": f"Ambiguous date for '{fname}' on page {bpage}: '{stated_val}'.",
                })
                current_requirements[fname] = None
                continue
            if stated_val is None or str(stated_val).strip() == "":
                continue

            # Ignore no-op restatements that match the original requirement
            orig_val = original_requirements.get(fname)
            if orig_val is not None and _same_semantic_value(fname, str(stated_val), str(orig_val)):
                node_id = f"sup_{fname}_p{bpage}"
                graph.add_node(EvidenceNode(node_id, f"Page {bpage}", bpage, fname, str(stated_val), cl.get("quote") or "", base_ref, bpage))
                if f"orig_{fname}" in graph.nodes:
                    graph.add_edge(EvidenceEdge(node_id, f"orig_{fname}", "SUPPORTS", fname, "Corrigendum explicitly preserves original value", f"Page {bpage}", bpage))
                continue

            field_claims.setdefault(fname, []).append({
                "bundle_page": bpage,
                "document_date": corr.get("document_date") or corr.get("issue_date"),
                "previous_value": cl.get("previous_value") or orig_val,
                "revised_value": stated_val,
                "quote": cl.get("quote") or "",
            })

    # Resolve each amended field deterministically
    for fname, claims_list in field_claims.items():
        if len(claims_list) > 1:
            dates = {normalize_date(c.get("document_date")) or c.get("document_date") for c in claims_list}
            distinct_vals = []
            for c in claims_list:
                if not any(_same_semantic_value(fname, c["revised_value"], v) for v in distinct_vals):
                    distinct_vals.append(c["revised_value"])
            if len(distinct_vals) > 1 and (len(dates) <= 1 or None in dates):
                unresolved_conflicts.append({
                    "field_name": fname,
                    "reason": f"Conflicting claims for '{fname}' without clear precedence: " + " vs ".join(str(c["revised_value"]) for c in claims_list),
                })
                current_requirements[fname] = None
                c_nodes = []
                for c in claims_list:
                    nid = f"conf_{fname}_p{c['bundle_page']}"
                    graph.add_node(EvidenceNode(nid, f"Page {c['bundle_page']}", c["bundle_page"], fname, str(c["revised_value"]), c["quote"], base_ref, c["bundle_page"]))
                    c_nodes.append(nid)
                if len(c_nodes) >= 2:
                    graph.add_edge(EvidenceEdge(c_nodes[1], c_nodes[0], "CONTRADICTS", fname, "Same-date conflicting claims", f"Page {claims_list[1]['bundle_page']}", claims_list[1]["bundle_page"]))
                continue

        latest = claims_list[-1]
        prev_val = original_requirements.get(fname)
        rev_val = latest["revised_value"]
        if fname == "required_documents" and prev_val and rev_val and str(prev_val).lower() not in str(rev_val).lower():
            rev_val = f"{prev_val}, {rev_val}"

        current_requirements[fname] = rev_val
        cat = FIELD_CATEGORY[fname]
        impact, action = map_change_to_impact(fname, cat, prev_val, rev_val, "RESOLVED")
        confirmed_amendments.append({
            "field_name": fname,
            "category": cat,
            "previous_value": prev_val,
            "revised_value": rev_val,
            "original_page": 1,
            "amendment_page": latest["bundle_page"],
            "relationship": "SUPERSEDES",
            "supporting_quote": latest["quote"],
            "impact_explanation": impact,
            "recommended_action": action,
        })
        node_id = f"rev_{fname}_p{latest['bundle_page']}"
        graph.add_node(EvidenceNode(node_id, f"Page {latest['bundle_page']}", latest["bundle_page"], fname, str(rev_val), latest["quote"], base_ref, latest["bundle_page"]))
        if f"orig_{fname}" in graph.nodes:
            graph.add_edge(EvidenceEdge(node_id, f"orig_{fname}", "SUPERSEDES", fname, "Implicit/explicit corrigendum revision", f"Page {latest['bundle_page']}", latest["bundle_page"]))

    # Clear current_requirements for referenced missing docs if mentioned
    for miss in missing_information:
        if "EMD" in miss.get("reason", "").upper():
            current_requirements["emd_amount"] = None

    orig_emd_num = normalize_currency(original_requirements.get("emd_amount"))
    curr_emd_num = normalize_currency(current_requirements.get("emd_amount"))
    emd_delta_inr = (curr_emd_num - orig_emd_num) if (orig_emd_num is not None and curr_emd_num is not None) else None

    if missing_information:
        overall_decision = "INCOMPLETE"
    elif unresolved_conflicts:
        overall_decision = "REVIEW REQUIRED"
    else:
        overall_decision = "RESOLVED"

    return {
        "case_id": case_id,
        "system": "satya",
        "provenance": "official_api_export",
        "model": "patram1.5-7B",
        "model_calls": model_calls,
        "total_tokens": total_tokens,
        "execution_seconds": round(elapsed_seconds, 2),
        "parse_error": False,
        "tender_reference": base_ref,
        "overall_decision": overall_decision,
        "emd_delta_inr": emd_delta_inr,
        "original_requirements": original_requirements,
        "current_requirements": current_requirements,
        "confirmed_amendments": confirmed_amendments,
        "unresolved_conflicts": unresolved_conflicts,
        "missing_information": missing_information,
        "evidence_edges": [
            {"source": e.source_id, "target": e.target_id, "relationship": e.relationship, "field_name": e.field_name, "page": e.page}
            for e in graph.edges
        ],
    }


def audit_pdf(pdf_path: Path, case_id: str = "CUSTOM", baseline: bool = False) -> dict[str, Any]:
    pages = render_pdf_pages_png(pdf_path, max_pages=8)
    t0 = time.perf_counter()
    total_tokens = 0

    if baseline:
        res = chat_images(BASELINE_PROMPT, pages, max_tokens=1400)
        total_tokens += res["usage"].get("total_tokens", 0)
        elapsed = round(time.perf_counter() - t0, 2)
        try:
            parsed = _extract_json(res["content"])
            if not isinstance(parsed, dict):
                raise ValueError("Baseline output is not a JSON object")
            parsed["case_id"] = case_id
            parsed["system"] = "baseline"
            parsed["provenance"] = "official_api_export"
            parsed["model"] = "patram1.5-7B"
            parsed["model_calls"] = 1
            parsed["total_tokens"] = total_tokens
            parsed["execution_seconds"] = elapsed
            parsed["parse_error"] = False
            return parsed
        except Exception as exc:
            return {
                "case_id": case_id,
                "system": "baseline",
                "provenance": "official_api_export",
                "model": "patram1.5-7B",
                "model_calls": 1,
                "total_tokens": total_tokens,
                "execution_seconds": elapsed,
                "parse_error": True,
                "error_detail": str(exc),
                "overall_decision": "PARSE_ERROR",
                "current_requirements": {},
                "confirmed_amendments": [],
                "unresolved_conflicts": [],
                "missing_information": [],
            }

    model_calls = 1
    res1 = chat_images(ORIGINAL_PROMPT, [pages[0]], max_tokens=800)
    total_tokens += res1["usage"].get("total_tokens", 0)
    try:
        orig = _extract_json(res1["content"])
    except Exception as exc:
        return {
            "case_id": case_id,
            "system": "satya",
            "provenance": "official_api_export",
            "model": "patram1.5-7B",
            "model_calls": model_calls,
            "total_tokens": total_tokens,
            "execution_seconds": round(time.perf_counter() - t0, 2),
            "parse_error": True,
            "error_detail": f"Original tender JSON parse error: {exc}",
            "overall_decision": "PARSE_ERROR",
            "current_requirements": {},
            "confirmed_amendments": [],
            "unresolved_conflicts": [],
            "missing_information": [],
        }

    corrigenda: list[dict[str, Any]] = []
    if len(pages) > 1:
        model_calls += 1
        prompt2 = CORRIGENDA_PROMPT.format(num_pages=len(pages) - 1)
        res2 = chat_images(prompt2, pages[1:], max_tokens=1400)
        total_tokens += res2["usage"].get("total_tokens", 0)
        try:
            parsed2 = _extract_json(res2["content"])
            if isinstance(parsed2, list):
                corrigenda = parsed2
            elif isinstance(parsed2, dict):
                corrigenda = [parsed2]
        except Exception as exc:
            return {
                "case_id": case_id,
                "system": "satya",
                "provenance": "official_api_export",
                "model": "patram1.5-7B",
                "model_calls": model_calls,
                "total_tokens": total_tokens,
                "execution_seconds": round(time.perf_counter() - t0, 2),
                "parse_error": True,
                "error_detail": f"Corrigenda JSON parse error: {exc}",
                "overall_decision": "PARSE_ERROR",
                "current_requirements": {},
                "confirmed_amendments": [],
                "unresolved_conflicts": [],
                "missing_information": [],
            }

    return resolve_tender_audit(
        orig=orig,
        corrigenda=corrigenda,
        case_id=case_id,
        total_tokens=total_tokens,
        elapsed_seconds=time.perf_counter() - t0,
        model_calls=model_calls,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run SATYA Patram 1.5 API audit on a tender PDF.")
    parser.add_argument("pdf", type=Path)
    parser.add_argument("--case-id", default="CUSTOM")
    parser.add_argument("--baseline", action="store_true")
    args = parser.parse_args()
    out = audit_pdf(args.pdf, case_id=args.case_id, baseline=args.baseline)
    print(json.dumps(out, indent=2, ensure_ascii=False))
