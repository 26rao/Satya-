"""SATYA core schemas: Temporal Evidence Graph, normalization, and impact mapping."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from datetime import datetime
import re
from typing import Literal, Optional

RelationshipType = Literal[
    "SUPERSEDES",
    "UNCHANGED",
    "CONTRADICTS",
    "DIFFERENT_FIELD",
    "UNRESOLVED",
    "SUPPORTS",
]

DecisionType = Literal["RESOLVED", "REVIEW REQUIRED", "INCOMPLETE"]
CategoryType = Literal["deadline", "financial", "eligibility", "documentation", "submission"]

VALID_RELATIONSHIPS: set[str] = {
    "SUPERSEDES",
    "UNCHANGED",
    "CONTRADICTS",
    "DIFFERENT_FIELD",
    "UNRESOLVED",
    "SUPPORTS",
}


@dataclass
class EvidenceNode:
    id: str
    document: str
    page: Optional[int]
    field_name: str
    value: Optional[str]
    quote: Optional[str]
    tender_ref: Optional[str] = None
    sequence_order: int = 0


@dataclass
class EvidenceEdge:
    source_id: str
    target_id: str
    relationship: RelationshipType
    field_name: str
    reason: str
    document: str
    page: Optional[int] = None


@dataclass
class ChangeRecord:
    field_name: str
    category: CategoryType
    previous_value: Optional[str]
    revised_value: Optional[str]
    original_document: Optional[str]
    original_page: Optional[int]
    amendment_document: Optional[str]
    amendment_page: Optional[int]
    supporting_quote: Optional[str]
    revision_relationship: RelationshipType
    impact_explanation: str
    recommended_action: str
    review_status: Literal["RESOLVED", "REVIEW_REQUIRED", "INCOMPLETE"]


@dataclass
class AuditReport:
    tender_reference: Optional[str]
    documents_processed: list[str]
    original_requirements: dict[str, Optional[str]]
    confirmed_amendments: list[ChangeRecord]
    current_requirements: dict[str, Optional[str]]
    unchanged_requirements: dict[str, Optional[str]]
    unresolved_conflicts: list[dict[str, Optional[str]]]
    missing_information: list[dict[str, Optional[str]]]
    evidence_nodes: list[EvidenceNode] = field(default_factory=list)
    evidence_edges: list[EvidenceEdge] = field(default_factory=list)
    bidder_impact: list[str] = field(default_factory=list)
    recommended_actions: list[dict[str, str]] = field(default_factory=list)
    overall_decision: DecisionType = "RESOLVED"

    def to_dict(self) -> dict:
        return asdict(self)


def normalize_currency(raw: Optional[str]) -> Optional[int]:
    """Parse Indian currency strings (e.g., 'Rs. 75,000', 'INR 2.5 Lakhs', '1.2 Cr') to integer INR."""
    if not raw or not isinstance(raw, str):
        return None
    text = raw.strip().lower().replace(",", "")
    if not text or any(tok in text for tok in ("tbd", "to be announced", "unclear", "n/a", "nil")):
        return None
    m = re.search(r"(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*(crore|cr|lakh|lakhs|lac|k|thousand)?", text)
    if not m:
        return None
    # Ensure there was either a currency marker or a number-only financial context
    num = float(m.group(1))
    unit = (m.group(2) or "").lower()
    multiplier = {
        "": 1,
        "k": 1_000,
        "thousand": 1_000,
        "lakh": 100_000,
        "lakhs": 100_000,
        "lac": 100_000,
        "crore": 10_000_000,
        "cr": 10_000_000,
    }[unit]
    return int(round(num * multiplier))


def normalize_date(raw: Optional[str]) -> Optional[str]:
    """Parse common Indian tender date formats to ISO YYYY-MM-DD, returning None if ambiguous."""
    if not raw or not isinstance(raw, str):
        return None
    cleaned = re.sub(r"(\d+)(st|nd|rd|th)\b", r"\1", raw.strip(), flags=re.IGNORECASE)
    cleaned = re.sub(r"\s+", " ", cleaned)
    # Strip trailing time like 'at 15:00 hrs' or '17:00 IST'
    date_part = re.split(r"\s+(?:at|by|@)\s+|\s+\d{1,2}:\d{2}", cleaned, maxsplit=1, flags=re.IGNORECASE)[0].strip(" ,.")
    formats = (
        "%Y-%m-%d",
        "%d-%m-%Y",
        "%d/%m/%Y",
        "%d.%m.%Y",
        "%d %B %Y",
        "%d %b %Y",
        "%B %d, %Y",
        "%b %d, %Y",
        "%d %B, %Y",
        "%d %b, %Y",
    )
    for fmt in formats:
        try:
            return datetime.strptime(date_part, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


class TemporalEvidenceGraph:
    """Tracks field-level claims across tender documents and resolves current values."""

    def __init__(self) -> None:
        self.nodes: dict[str, EvidenceNode] = {}
        self.edges: list[EvidenceEdge] = []

    def add_node(self, node: EvidenceNode) -> None:
        self.nodes[node.id] = node

    def add_edge(self, edge: EvidenceEdge) -> None:
        if edge.relationship not in VALID_RELATIONSHIPS:
            raise ValueError(f"Invalid relationship: {edge.relationship}")
        self.edges.append(edge)

    def resolve_field(self, field_name: str) -> tuple[Optional[str], Literal["RESOLVED", "REVIEW_REQUIRED", "INCOMPLETE"], Optional[EvidenceNode]]:
        """Resolve a field's current value without letting unrelated amendments erase prior ones."""
        field_nodes = sorted(
            (n for n in self.nodes.values() if n.field_name == field_name),
            key=lambda n: n.sequence_order,
        )
        if not field_nodes:
            return None, "INCOMPLETE", None

        field_edges = [e for e in self.edges if e.field_name == field_name]
        if any(e.relationship == "CONTRADICTS" for e in field_edges):
            return None, "REVIEW_REQUIRED", field_nodes[-1]
        if any(e.relationship == "UNRESOLVED" for e in field_edges):
            return None, "REVIEW_REQUIRED", field_nodes[-1]

        superseded_ids = {e.target_id for e in field_edges if e.relationship == "SUPERSEDES"}
        active = [n for n in field_nodes if n.id not in superseded_ids]
        if not active:
            return None, "REVIEW_REQUIRED", field_nodes[-1]

        latest = active[-1]
        if latest.value is None or str(latest.value).strip() == "":
            return None, "INCOMPLETE", latest
        return latest.value, "RESOLVED", latest


IMPACT_TEMPLATES: dict[CategoryType, tuple[str, str]] = {
    "deadline": (
        "Schedule window for '{field}' changed from {prev} to {rev}.",
        "Update internal bid calendar and portal submission schedule to reflect {rev}.",
    ),
    "financial": (
        "Financial obligation '{field}' revised from {prev} to {rev}.",
        "Arrange the revised instrument/amount ({rev}) and verify acceptable payment mode before submission.",
    ),
    "eligibility": (
        "Qualification criterion '{field}' updated from {prev} to {rev}.",
        "Reassess bidder eligibility and supporting credentials against the revised threshold ({rev}).",
    ),
    "documentation": (
        "Document requirement '{field}' updated from {prev} to {rev}.",
        "Obtain, verify, and attach the required document/certificate ({rev}) in the bid packet.",
    ),
    "submission": (
        "Submission instruction '{field}' changed from {prev} to {rev}.",
        "Update bid packaging and delivery/portal workflow to follow: {rev}.",
    ),
}


def map_change_to_impact(
    field_name: str,
    category: CategoryType,
    previous_value: Optional[str],
    revised_value: Optional[str],
    review_status: Literal["RESOLVED", "REVIEW_REQUIRED", "INCOMPLETE"],
) -> tuple[str, str]:
    """Generate a clear, non-overclaiming impact explanation and recommended action."""
    if review_status == "REVIEW_REQUIRED":
        return (
            f"Conflicting or ambiguous revision for '{field_name}' (previous: {previous_value or 'unknown'}, candidate: {revised_value or 'unclear'}).",
            f"Escalate '{field_name}' for human procurement officer review and seek formal clarification from the tendering authority.",
        )
    if review_status == "INCOMPLETE":
        return (
            f"Missing or incomplete evidence for '{field_name}'.",
            f"Locate the missing document/page for '{field_name}' before finalizing the bid.",
        )
    impact_tpl, action_tpl = IMPACT_TEMPLATES[category]
    prev_str = previous_value or "not specified"
    rev_str = revised_value or "not specified"
    return (
        impact_tpl.format(field=field_name, prev=prev_str, rev=rev_str),
        action_tpl.format(field=field_name, prev=prev_str, rev=rev_str),
    )
