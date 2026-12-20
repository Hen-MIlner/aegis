# A.E.G.I.S.

**Autonomous Enhanced Guidance & Intelligence System**

A.E.G.I.S. is a defensive threat-intelligence platform for ForgeHacks December 2026. It combines passive intelligence lookups, evidence normalisation, transparent risk assessment and AI-assisted explanations.

> Status: foundation and architecture stage. Application functionality is not yet implemented.

## Objectives
- Investigate URLs, domains, IP addresses and file hashes using passive reputation lookups.
- Collect findings from independent intelligence providers.
- Preserve source attribution, timestamps, confidence and uncertainty.
- Produce explainable risk assessments, not unsupported AI verdicts.
- Generate reports that distinguish evidence from AI interpretation.

## Planned stack
- Next.js, React and TypeScript
- Tailwind CSS
- Supabase Auth and Postgres
- Vercel
- DeepSeek through a server-side provider adapter
- Candidate sources: URLhaus, ThreatFox, MalwareBazaar, Google Safe Browsing and VirusTotal

Provider terms, quotas, credentials and attribution requirements must be verified before implementation.

## Workflow
1. Validate and classify the submitted indicator.
2. Create an investigation record.
3. Query applicable providers using passive lookups.
4. Normalise findings and preserve provenance.
5. Calculate risk with documented deterministic rules.
6. Generate an evidence-grounded AI explanation.
7. Save the report and its limitations.

## Documentation
- [Architecture](./ARCHITECTURE.md)
- [Database design](./docs/DATABASE_SCHEMA.md)
- [API specification](./docs/API_SPEC.md)
- [Environment template](./.env.example)

## Security
Never expose Supabase secret keys or provider credentials in the browser. Enable and test RLS for user data. Validate inputs, constrain outbound requests to approved provider hosts, and treat external data and AI output as untrusted. Do not execute submitted files, browse submitted suspicious URLs, or perform unauthorised active scanning.

This repository currently contains planning documents only. Migrations, application code, provider adapters, tests and deployment are future work.
