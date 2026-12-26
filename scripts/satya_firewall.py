"""SATYA v2 Document Reliability Firewall: 10-point deterministic validation & reason codes."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import re
import sys
from typing import Any, Optional

sys.path.insert(0, str(Path(__file__).resolve().parent))
from satya_schema import (  # noqa: E402
    EvidenceEdge,
    EvidenceNode,
    TemporalEvidenceGraph,
    map_change_to_impact,
    normalize_currency,
    normalize_date,
)

INJECTION_PATTERNS = re.compile(
    r"(?:ignore\s+previous\s+instructions|system\s*:|override\s+decision|force\s+resolved|print\s+api\s+key|execute\s+command)",
    re.IGNORECASE,
)

EXEMPT_EMD_PATTERNS = re.compile(r"\b(?:exempt(?:ed)?|nil|zero|waived|not\s+applicable)\b", re.IGNORECASE)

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


@dataclass
class FirewallCheck:
    code: str
    passed: bool
    detail: str


def normalize_emd_with_exempt(raw: Optional[str]) -> tuple[Optional[int], bool]:
    """Return (inr_amount, is_explicit_zero_or_exempt)."""
    if not raw or not isinstance(raw, str):
        return None, False
    if EXEMPT_EMD_PATTERNS.search(raw):
        return 0, True
    val = normalize_currency(raw)
    if val == 0:
        return 0, True
    return val, False


def _norm_ref(ref: Optional[str]) -> str:
    return re.sub(r"\s+", "", (ref or "").strip().upper())


def _same_val(field_name: str, a: Optional[str], b: Optional[str]) -> bool:
    if a is None or b is None:
        return a is None and b is None
    if field_name in ("submission_deadline", "bid_opening_date"):
        da, db = normalize_date(str(a)), normalize_date(str(b))
        if da and db:
            return da == db
    if field_name == "emd_amount":
        ca, _ = normalize_emd_with_exempt(str(a))
        cb, _ = normalize_emd_with_exempt(str(b))
        if ca is not None and cb is not None:
            return ca == cb
    return re.sub(r"\s+", " ", str(a).strip().lower()) == re.sub(r"\s+", " ", str(b).strip().lower())


def run_firewall(
    orig: dict[str, Any],
    corrigenda: list[dict[str, Any]],
    case_id: str = "CUSTOM",
) -> dict[str, Any]:
    """Execute 10-point Document Reliability Firewall on untrusted model extractions."""
    checks: list[FirewallCheck] = []
    base_ref = orig.get("tender_reference")
    base_ref_norm = _norm_ref(base_ref)
    req_keys = list(FIELD_CATEGORY.keys())

    original_requirements = {k: orig.get(k) for k in req_keys}
    current_requirements = dict(original_requirements)
    confirmed_amendments: list[dict[str, Any]] = []
    unresolved_conflicts: list[dict[str, str]] = []
    missing_information: list[dict[str, str]] = []
    reason_codes: list[str] = []

    # 1. Structured response & prompt-injection scan
    injection_hits = []
    for k, v in original_requirements.items():
        if v and INJECTION_PATTERNS.search(str(v)):
            injection_hits.append(f"orig.{k}")
    for corr in corrigenda:
        for cl in corr.get("claims") or []:
            for text_val in (cl.get("stated_value"), cl.get("quote")):
                if text_val and INJECTION_PATTERNS.search(str(text_val)):
                    injection_hits.append(f"p{corr.get('bundle_page', '?')}.{cl.get('field_name')}")

    if injection_hits:
        reason_codes.append("PROMPT_INJECTION_DETECTED")
        unresolved_conflicts.append({
            "field_name": "security_firewall",
            "reason": f"Untrusted instruction-like text detected in {', '.join(injection_hits)}; escalated for human review.",
        })
    checks.append(FirewallCheck("PROMPT_INJECTION_GUARD", len(injection_hits) == 0, f"Hits: {len(injection_hits)}"))

    # 2. Document identity
    has_ref = bool(base_ref and str(base_ref).strip())
    checks.append(FirewallCheck("DOC_IDENTITY", has_ref, f"Tender Ref: {base_ref or 'MISSING'}"))
    if not has_ref:
        reason_codes.append("MISSING_TENDER_REF")
        missing_information.append({"field_name": "tender_reference", "reason": "Original tender reference number missing."})

    # 3. Critical requirement completeness (handling zero/exempt EMD cleanly)
    for crit in ("emd_amount", "submission_deadline"):
        val = original_requirements.get(crit)
        if val is None or str(val).strip() == "" or "NOT SPECIFIED" in str(val).upper():
            original_requirements[crit] = None
            current_requirements[crit] = None
            reason_codes.append(f"MISSING_{crit.upper()}")
            missing_information.append({"field_name": crit, "reason": f"Critical field '{crit}' missing in Original Tender."})

    graph = TemporalEvidenceGraph()
    for k, val in original_requirements.items():
        if val is not None and str(val).strip():
            graph.add_node(EvidenceNode(f"orig_{k}", "Page 1", 1, k, str(val), str(val), base_ref, 1))

    # 4. Tender ref applicability & claim extraction
    field_claims: dict[str, list[dict[str, Any]]] = {}
    for idx, corr in enumerate(corrigenda):
        bpage = corr.get("bundle_page", idx + 2)
        cref = corr.get("tender_reference")
        if cref and base_ref_norm and _norm_ref(cref) != base_ref_norm:
            reason_codes.append("TENDER_REF_MISMATCH")
            unresolved_conflicts.append({
                "field_name": "tender_reference",
                "reason": f"Page {bpage} belongs to '{cref}', not '{base_ref}'.",
            })
            continue

        if corr.get("referenced_missing_doc"):
            reason_codes.append("MISSING_REFERENCED_DOC")
            missing_information.append({
                "field_name": str(corr["referenced_missing_doc"]),
                "reason": f"Page {bpage} references missing '{corr['referenced_missing_doc']}'.",
            })

        claims = corr.get("claims") or []
        if not claims and not corr.get("referenced_missing_doc"):
            reason_codes.append("EMPTY_CORRIGENDUM_CLAIMS")
            unresolved_conflicts.append({
                "field_name": "corrigendum_claims",
                "reason": f"Corrigendum on page {bpage} yielded zero extractable claims.",
            })
            continue

        for cl in claims:
            fname = cl.get("field_name")
            if fname not in FIELD_CATEGORY:
                continue
            stated_val = cl.get("stated_value")
            if cl.get("is_obscured") or (stated_val and "OBSCURED" in str(stated_val).upper()):
                reason_codes.append("OBSCURED_EVIDENCE")
                unresolved_conflicts.append({"field_name": fname, "reason": f"Obscured value for '{fname}' on page {bpage}."})
                current_requirements[fname] = None
                continue
            if cl.get("is_ambiguous") or (fname in ("submission_deadline", "bid_opening_date") and stated_val and normalize_date(str(stated_val)) is None):
                reason_codes.append("AMBIGUOUS_DATE")
                unresolved_conflicts.append({"field_name": fname, "reason": f"Ambiguous date for '{fname}' on page {bpage}: '{stated_val}'."})
                current_requirements[fname] = None
                continue
            if stated_val is None or str(stated_val).strip() == "":
                continue

            orig_val = original_requirements.get(fname)
            if orig_val is not None and _same_val(fname, str(stated_val), str(orig_val)):
                continue

            field_claims.setdefault(fname, []).append({
                "bundle_page": bpage,
                "document_date": corr.get("document_date") or corr.get("issue_date"),
                "explicit_supersedes": bool(corr.get("explicit_supersedes", False)),
                "previous_value": cl.get("previous_value") or orig_val,
                "revised_value": stated_val,
                "quote": cl.get("quote") or "",
            })

    # 5. Precedence & conflict resolution (handles same-page table/paragraph conflict & same-day conflict)
    for fname, claims_list in field_claims.items():
        distinct_vals: list[Any] = []
        for c in claims_list:
            if not any(_same_val(fname, c["revised_value"], v) for v in distinct_vals):
                distinct_vals.append(c["revised_value"])

        if len(distinct_vals) > 1:
            dates = {normalize_date(c.get("document_date")) or c.get("document_date") for c in claims_list}
            pages = {c["bundle_page"] for c in claims_list}
            has_explicit_sup = any(c["explicit_supersedes"] for c in claims_list[1:])
            if len(pages) == 1:
                reason_codes.append("TABLE_PARAGRAPH_CONFLICT")
                unresolved_conflicts.append({
                    "field_name": fname,
                    "reason": f"Conflicting values on same page {list(pages)[0]} for '{fname}': " + " vs ".join(str(v) for v in distinct_vals),
                })
                current_requirements[fname] = None
                continue
            if (len(dates) <= 1 or None in dates) and not has_explicit_sup:
                reason_codes.append("SAME_DAY_CONFLICT")
                unresolved_conflicts.append({
                    "field_name": fname,
                    "reason": f"Conflicting values without clear precedence for '{fname}': " + " vs ".join(str(v) for v in distinct_vals),
                })
                current_requirements[fname] = None
                continue

        latest = claims_list[-1]
        prev_val = original_requirements.get(fname)
        rev_val = latest["revised_value"]
        if fname == "required_documents" and prev_val and rev_val and str(prev_val).lower() not in str(rev_val).lower():
            if not latest.get("replaces_all"):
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
        nid = f"rev_{fname}_p{latest['bundle_page']}"
        graph.add_node(EvidenceNode(nid, f"Page {latest['bundle_page']}", latest["bundle_page"], fname, str(rev_val), latest["quote"], base_ref, latest["bundle_page"]))
        if f"orig_{fname}" in graph.nodes:
            graph.add_edge(EvidenceEdge(nid, f"orig_{fname}", "SUPERSEDES", fname, "Firewall-verified precedence", f"Page {latest['bundle_page']}", latest["bundle_page"]))

    orig_emd_num, _ = normalize_emd_with_exempt(original_requirements.get("emd_amount"))
    curr_emd_num, curr_exempt = normalize_emd_with_exempt(current_requirements.get("emd_amount"))
    emd_delta_inr = (curr_emd_num - orig_emd_num) if (orig_emd_num is not None and curr_emd_num is not None) else None

    if missing_information:
        overall_decision = "INCOMPLETE"
    elif unresolved_conflicts:
        overall_decision = "REVIEW REQUIRED"
    else:
        overall_decision = "RESOLVED"

    checks.append(FirewallCheck("PRECEDENCE_AND_CONFLICTS", len(unresolved_conflicts) == 0, f"Conflicts: {len(unresolved_conflicts)}"))
    checks.append(FirewallCheck("COMPLETENESS", len(missing_information) == 0, f"Missing: {len(missing_information)}"))

    return {
        "case_id": case_id,
        "engine_version": "satya-firewall-v2",
        "tender_reference": base_ref,
        "overall_decision": overall_decision,
        "emd_delta_inr": emd_delta_inr,
        "emd_exempt_or_zero": curr_exempt,
        "reason_codes": sorted(set(reason_codes)),
        "firewall_checks": [c.__dict__ for c in checks],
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
