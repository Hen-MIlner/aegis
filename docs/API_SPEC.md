# A.E.G.I.S. — API Specification

**Version:** 1.0 · **Status:** Proposed; endpoints are not implemented.

All endpoints are server-side Next.js route handlers. Authenticate every caller, validate inputs, enforce ownership, apply rate limits and return consistent errors.

## Response conventions
Successful responses return the resource under a stable field such as `data`. Errors use a consistent structure, for example:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The submitted indicator is not valid."
  }
}
```
Never return stack traces, credentials, access tokens or raw internal errors.

## Routes
- `POST /api/investigations` — authenticate, validate/canonicalise the indicator without contacting it, rate-limit, create an owned record and start provider lookups; return ID and status.
- `GET /api/investigations` — paginated list for the authenticated user. Never trust a client-supplied user ID for ownership.
- `GET /api/investigations/[id]` — return investigation, evidence and report metadata only after ownership verification.
- `GET /api/intelligence/[provider]` — expose safe integration status only; no credentials or internal network details.
- `GET /api/reports/[id]` — return a report only if its parent investigation belongs to the caller.
- `POST /api/reports` — generate a report from a completed investigation after verifying ownership; send structured evidence and assessment to the AI layer.

Allowed target types: `url`, `domain`, `ip`, `hash`.

## Shared result types
```ts
export type ProviderStatus =
  | "success"
  | "not_found"
  | "rate_limited"
  | "unavailable"
  | "error";

export type IntelligenceFinding = {
  type: string;
  description: string;
  confidence: number | null;
  reference: string | null;
  observedAt?: string | null;
};

export type IntelligenceResult = {
  provider: string;
  target: string;
  status: ProviderStatus;
  findings: IntelligenceFinding[];
  checkedAt: string;
  durationMs?: number;
};
```

A `not_found` result means that provider returned no matching record; it does not prove the target is safe.

## Investigation lifecycle
```text
pending → collecting → analysing → completed
                 Any stage may become failed.
```
Keep partial provider failures explicit. An unavailable provider need not fail the entire investigation if enough evidence remains for a clearly labelled partial result.

## Validation and outbound safety
- Parse and validate each indicator according to its declared type.
- Reject malformed, oversized or ambiguous inputs.
- Preserve submitted values for audit context where appropriate.
- Never fetch a user-submitted URL during initial lookup.
- Prevent SSRF in any future outbound-request feature.
- Use fixed, allowlisted provider API hosts, not user-controlled destinations.
- Apply provider-specific timeouts and response-size limits.
- Treat provider responses as untrusted data.

## AI analysis contract
Input: normalised evidence, provider identities/timestamps, deterministic score and rule version, and explicit failures/missing data.

Output: plain-language summary, explanation of the existing score, evidence-linked observations, defensive recommendations, uncertainties and limitations.

AI must not invent detections or sources, change the deterministic score, or describe absence of evidence as proof of safety. Validate structured output before saving it.

## Operational requirements
Authenticate private routes; enforce ownership on every read/write; rate-limit investigation and report creation; use correlation IDs; apply timeouts and bounded retries; avoid logging secrets; keep provider credentials server-side; test validation, ownership, provider adapters and partial failures.
