# A.E.G.I.S.

**Autonomous Enhanced Guidance & Intelligence System**

A.E.G.I.S. is a defensive threat-intelligence platform for ForgeHacks December 2026. It is designed to combine passive intelligence lookups, evidence normalisation, transparent deterministic risk assessment and AI-assisted explanations.

## Current implementation

- Next.js 15, React and TypeScript application.
- Supabase Postgres schema with row-level security.
- Supabase email/password authentication using server-managed sessions.
- Authenticated dashboard with live, owner-scoped database counts and investigation history.
- Initial database migration in `supabase/migrations/`.

The investigation submission workflow, intelligence provider adapters, deterministic risk engine and AI reporting are not implemented yet.

## Local development

1. Install Node.js 20.9 or later.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` using the values from your Supabase project.
5. In Supabase Authentication settings, configure the site URL and allowed redirect URL for your local app (for example, `http://localhost:3000/auth/callback`).
6. Start the app with `npm run dev`.

Use `npm run typecheck`, `npm run lint` and `npm run build` to validate changes.

## Environment variables

Only the Supabase URL and publishable key are exposed to the browser. The publishable key is designed for client use and does not bypass row-level security.

`SUPABASE_SECRET_KEY`, AI provider keys and threat-intelligence credentials are server-only. Never add secrets to client components, commit real credentials, or use a service credential in browser code.

For Vercel, add the public Supabase variables to the A.E.G.I.S. project for Preview and Production deployments. Add private provider credentials only when their server-side integrations are implemented.

## Security model

- User data is protected by row-level security and ownership constraints.
- Browser database access is read-scoped except for a user's own profile.
- Investigation, evidence, report and activity writes are reserved for trusted server-side operations.
- External intelligence and AI output must be treated as untrusted evidence.
- A.E.G.I.S. does not execute submitted files, automatically browse suspicious URLs or perform unauthorised active probing.

## Project documentation

- [Architecture](./ARCHITECTURE.md)
- [Database schema](./docs/DATABASE_SCHEMA.md)
- [API specification](./docs/API_SPEC.md)
- [Environment template](./.env.example)
