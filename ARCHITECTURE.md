# A.E.G.I.S. — System Architecture

**Version:** 1.0 · **Status:** Proposed; implementation pending.

## Scope
A.E.G.I.S. is a defensive threat-intelligence investigation platform. A user submits a URL, domain, IP address or file hash. Approved providers return intelligence; the system normalises evidence, calculates a transparent risk assessment and generates an evidence-grounded explanation.

Only passive lookups are in scope. The platform does not execute submitted files, crawl suspicious sites, exploit systems or perform unauthorised active scanning.

## Architecture
```text
User → Next.js application → Investigation orchestrator
                                ├─ validation and classification
                                ├─ provider adapters
                                ├─ evidence normalisation
                                ├─ deterministic risk assessment
                                └─ AI explanation/report
                                     ↓
                         Supabase · Intelligence APIs · AI provider
```

## Stack
- Next.js, React and TypeScript for the application and server-side routes.
- Tailwind CSS for styling.
- Supabase Auth and Postgres for identity and data.
- Vercel for hosting.
- DeepSeek for AI explanations behind a provider-neutral server-side adapter.

## Proposed layout
```text
aegis/
├── app/                 # dashboard, investigations, reports, API
├── components/          # dashboard, investigation, report and UI
├── lib/                 # supabase, intelligence, analysis, risk, validation
├── types/
├── docs/
├── supabase/migrations/
├── public/
├── .env.example
├── .gitignore
├── ARCHITECTURE.md
└── README.md
```

## Core services
**Investigation orchestrator:** validates targets, creates records, coordinates providers, stores evidence and initiates assessment/reporting.

**Provider adapters:** isolate provider-specific formats and handle timeouts, rate limits and errors. Initial candidates: URLhaus, ThreatFox, MalwareBazaar, Google Safe Browsing and VirusTotal. Verify each provider's terms, quotas, credentials, permitted use and attribution before enabling it. Do not assume every provider supports every indicator type.

**Evidence normaliser:** stores provider identity, source reference, collection time, finding type and normalised data. Preserve provenance for every conclusion.

**Risk engine:** deterministic and versioned; AI does not choose the score. Consider source reliability, relevance, recency, corroboration and confidence. Provisional display bands: 0–19 Low, 20–39 Moderate, 40–69 High, 70–100 Critical. These are product conventions, not calibrated probabilities. No detection is not proof of safety; unknown and inconclusive outcomes must remain possible.

**AI explanation:** explains findings, uncertainty and defensive next steps. It must not invent sources, timestamps or detections, or change the deterministic score.

## Data model
See [Database Schema](./docs/DATABASE_SCHEMA.md). Proposed tables: `profiles`, `threat_sources`, `investigations`, `evidence`, `reports` and `activity_logs`.

## API design
See [API Specification](./docs/API_SPEC.md). Provider and AI requests stay server-side. Authenticate callers, validate input, verify ownership and rate-limit requests.

## Security
- Enable RLS on every exposed table; users can access only their own records.
- Never expose Supabase secret/service-role keys or provider/AI credentials to the browser.
- Use publishable keys for browser access and server-only secrets for privileged operations.
- Do not trust user-editable metadata for authorisation.
- Avoid publicly executable privileged functions and unnecessary SECURITY DEFINER functions.
- Treat provider responses and AI content as untrusted.
- Prevent SSRF; use fixed allowlisted provider hosts, bounded requests and timeouts.
- Avoid logging secrets or unnecessary personal data.
- Test RLS with separate user accounts.

## Reliability
Represent provider outcomes explicitly: success, not_found, rate_limited, unavailable or error. Never interpret provider failure as a clean result. Record correlation IDs, provider, duration and safe error metadata.

## Implementation phases
1. Repository foundation and documentation.
2. Reviewed Supabase schema, RLS and authentication.
3. Next.js shell and dashboard.
4. Provider adapter framework and integrations.
5. Investigation orchestration and evidence normalisation.
6. Versioned risk assessment and AI explanation.
7. Reports, history, tests and accessibility.
8. Deployment, monitoring and demo preparation.

## Open decisions
Authentication and roles; provider access and terms; risk calibration/versioning; background jobs; data retention; final visual identity.
