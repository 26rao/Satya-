# Recorded Playground Result Format

Because the BharatGen Playground runs hosted Patram 1.5 inference in the user's authenticated browser session, genuine runs are captured into `results/baseline/<CASE_ID>.json` and `results/satya/<CASE_ID>.json`.

Each file must follow this schema (with `provenance` set to `"manual_playground_capture"` or `"official_api_export"`):

```json
{
  "case_id": "DEV-02",
  "system": "satya",
  "provenance": "manual_playground_capture",
  "credits_used": 15,
  "execution_seconds": 18.4,
  "tender_reference": "BSRN/2026/NIT-102",
  "overall_decision": "RESOLVED",
  "current_requirements": {
    "submission_deadline": "05 January 2027 at 15:00 hrs",
    "bid_opening_date": "06 January 2027 at 11:00 hrs",
    "emd_amount": "Rs. 50,000",
    "performance_security": "5% of contract value",
    "minimum_turnover": "Rs. 25 Lakhs average annual turnover over last 3 financial years",
    "experience_requirement": "Minimum 2 similar completed works in the last 5 years",
    "technical_eligibility": "Valid Class-B Electrical / Civil Contractor Registration",
    "required_documents": "PAN Card, GST Registration Certificate, Audited Balance Sheets (3 yrs), Signed Tender Acceptance Letter",
    "submission_method": "Online via State e-Procurement Portal with Class-III Digital Signature Certificate (DSC)"
  },
  "confirmed_amendments": [
    {
      "field_name": "submission_deadline",
      "category": "deadline",
      "previous_value": "28 December 2026 at 15:00 hrs",
      "revised_value": "05 January 2027 at 15:00 hrs",
      "original_page": 1,
      "amendment_page": 2,
      "supporting_quote": "Bid Submission Deadline is hereby extended from 28 December 2026 at 15:00 hrs to 05 January 2027 at 15:00 hrs.",
      "recommended_action": "Update internal bid calendar and portal submission schedule to reflect 05 January 2027 at 15:00 hrs."
    }
  ],
  "unresolved_conflicts": [],
  "missing_information": []
}
```
