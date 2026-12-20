# A.E.G.I.S.

**Autonomous Enhanced Guidance & Intelligence System**

A.E.G.I.S. is a defensive threat-intelligence platform for ForgeHacks December 2026. It combines passive intelligence lookups, evidence normalisation, transparent deterministic risk assessment and AI-assisted explanations.

## Current implementation

- Next.js 15, React and TypeScript.
- Supabase Postgres with row-level security and email/password authentication.
- Authenticated dashboard and owner-scoped investigation intake.
- Passive provider adapters for URLhaus and ThreatFox.
- Normalised provider check records saved to the evidence table.
- Explicit provider states: success, not found, rate limited, unavailable and error.
- User-submitted URLs are never opened or fetched by A.E.G.I.S.

The deterministic risk engine and AI reporting are not implemented yet. A provider returning no match is not evidence that an indicator is safe.

## Intelligence providers

URLhaus is queried for URL indicators. ThreatFox supports exact URL, domain and IP lookups, plus MD5 and SHA-256 hash searches. ThreatFox's documented hash endpoint does not support SHA-1; those checks are explicitly marked unavailable.

Both community APIs require an abuse.ch Auth-Key. Add it as the server-only `ABUSECH_AUTH_KEY` environment variable in Vercel for the environments you want to use. Never use a `NEXT_PUBLIC_` prefix for this credential. If it is absent, the app records the provider as unavailable rather than pretending a lookup succeeded.

Community API access is subject to abuse.ch fair-use and terms. Review the provider documentation before production or commercial use:
- [URLhaus Community API](https://urlhaus.abuse.ch/api/)
- [ThreatFox Community API](https://threatfox.abuse.ch/api/)

## Local development

1. Install Node.js 20.9 or later.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set the Supabase URL and publishable key.
5. Set `ABUSECH_AUTH_KEY` to enable URLhaus and ThreatFox lookups.
6. Configure the Supabase Auth site URL and callback allowlist for your local and deployed app.
7. Start the app with `npm run dev`.

Validation commands: `npm run typecheck`, `npm run lint` and `npm run build`.

## Security boundaries

- User data is protected by row-level security and ownership checks.
- Provider credentials remain server-side.
- Provider API destinations are fixed; submitted indicators are never used as request destinations.
- Provider responses are untrusted evidence and must not be treated as instructions.
- No submitted files are executed, no suspicious URLs are browsed, and no unauthorised active probing is performed.
