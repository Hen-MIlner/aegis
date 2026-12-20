# A.E.G.I.S. — Database Schema Design

**Version:** 1.0 · **Status:** Design draft only; not an executable migration.

Review this model and convert it into versioned SQL migrations before applying it to a live project.

## Proposed tables

### profiles
`id uuid` primary key referencing `auth.users(id)`; `display_name text`; `created_at timestamptz`; `updated_at timestamptz`.

### threat_sources
`id uuid` primary key; `name text` unique; `provider_type text`; optional `description text` and `website_url text`; `enabled boolean`; `created_at timestamptz`. Never store provider secrets here.

### investigations
`id uuid` primary key; `user_id uuid` referencing `auth.users(id)`; `target text`; `target_type text` (url, domain, ip or hash); `status text` (pending, collecting, analysing, completed or failed); nullable `risk_score integer` (0–100); `risk_level text` (unknown, low, moderate, high or critical); `created_at timestamptz`; nullable `completed_at timestamptz`.

### evidence
`id uuid` primary key; `investigation_id uuid` parent reference; nullable `source_id uuid`; `finding_type text`; `finding_data jsonb`; optional `confidence numeric` (0–1); `source_reference text`; `collected_at timestamptz`.

### reports
`id uuid` primary key; `investigation_id uuid` parent reference; `summary text`; `risk_explanation text`; `recommendations jsonb`; `uncertainties jsonb`; nullable `model_used text`; `created_at timestamptz`.

### activity_logs
`id uuid` primary key; nullable `user_id uuid` and `investigation_id uuid`; `event_type text`; `event_data jsonb`; `created_at timestamptz`. Store safe metadata only, never credentials or unnecessary personal data.

## Relationships
- `profiles.id` → `auth.users.id`
- `investigations.user_id` → `auth.users.id`
- `evidence.investigation_id` → `investigations.id`
- `evidence.source_id` → `threat_sources.id`
- `reports.investigation_id` → `investigations.id`
- `activity_logs.user_id` → `auth.users.id`
- `activity_logs.investigation_id` → `investigations.id`

## Access model
Enable RLS on all six tables. Users may read only their own profile and activity, and investigations they own. Evidence and reports are readable only when the parent investigation belongs to them. Authenticated users may read enabled provider records; provider registry writes are administrative/server-side only.

Create investigations and write evidence/reports through trusted server-side code after authentication and ownership checks. If direct client writes are later required, add narrow policies with ownership checks and suitable `WITH CHECK` clauses. Never rely on `TO authenticated` alone or user-editable auth metadata for ownership.

## Indexes to consider
`investigations(user_id)`, `investigations(created_at desc)`, `evidence(investigation_id)`, `evidence(source_id)`, `reports(investigation_id)`, `activity_logs(user_id)`.

## Decisions before migration
Define versioned risk-assessment metadata, raw provider response retention, deletion/retention rules, allowed status values, report ownership strategy, and activity-log pagination/retention.

**Deployment warning:** This is a design document, not SQL. Do not paste it into the Supabase SQL editor. Create and review a proper migration first, then run security advisors and test access with multiple users.
