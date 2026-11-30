# Engineering practice profile

<!--
Read by the engineering-practice plugin's skills (way-of-working, telemetry, secrets, untrusted-content, design-gap,
feature-flags, testing, service-conventions, llm-evals, database-changes, identity-and-roles).
Facts about THIS repository only; the skills hold the method. Delete a section that does not apply: a missing section
means "use the skill's default". Never put a secret value, a real identifier or an internal host name here if the
repository is public.
-->

## Rules this repository adds

<!-- Extra rules that always hold, numbered. They add to way-of-working and never weaken it. -->
- <e.g. no outbound network in the build; every tool call writes an audit record first>

## One-way changes here

<!-- Added to way-of-working's list. -->
- <e.g. writing content labelled not-kept to disk; changing a tool's name once another host uses it>

## Design status

- Status table: <`AGENTS.md`, section "Status of the design" | `docs/status.md`>
- Decision records: <`docs/adr/NNNN-<slug>.md`>
- Seams to code against while an area is open: <interface or module, per undecided area>

## Verify

| Change touches | Run |
|---|---|
| anything | `<command>` |

## Telemetry

- Stack: <OpenTelemetry to <collector> | structured logs to <store> | …>
- Allow-list of attribute keys: <file>; collector allow-list: <file>; canary test: `<command>`
- Log style: <source-generated log methods | structured logger with named fields>
- Identity on spans and logs: <`user.id` | none>
- Signals every feature emits: <table or list, or "none">
- Dashboards and alerts live in: <folder>
- Where on-call looks: <log query, trace search>
- Default rule "metadata only" applies: <yes | no, because …>

## Secrets

- Secret store and how values reach the app: <sealed secrets mounted as files | external secrets from <store> | …>
- Scan: `<command>`; allow a false alarm with `<marker>`
- Rotation: <how, who>
- Where a leak is reported: <channel or person>

## Untrusted content

<!-- Only for a repository whose application feeds text to a model. -->
- The one place text reaches the model: <module or file>
- Envelope and strip rules: <file>; patterns and their tests: <file>
- What a flagged run may still do: <rule>
- Attack-success ceiling: <metric and threshold, where measured>

## Feature flags

- Mechanism: <library or table, evaluated where>
- Registry of release flags: <file with owner and removal date>; at most <n> at once
- Administrator's switch: <where, audited how>

## Testing

| Layer | Proves | Command | State |
|---|---|---|---|
| unit and slice | logic, each outcome including denied and failing | `<command>` | built |
| authorisation matrix | every endpoint against every kind of caller | `<command>` | <built | not built> |
| canaries | markers reach no log, trace, database or disk | `<command>` | |
| end to end | the few journeys a user takes | `<command>` | |
| security claims | one row per claim in the repository's rules | | |

- Test identities: <how tests sign in as a caller that may and one that may not>
- Fixtures are synthetic: <where they live>

## Conventions

- Configuration: <typed, validated at start, one options object per module | …>
- Error model and the one place errors are mapped: <file>
- Outbound calls: <client and resilience policy>
- Time and ids: <injected clock, UUIDv7>
- Health: <`/alive` and `/health`: what each checks>
- Compatibility: <how the API, events and storage change by adding; where the previous version is tested>
- Reproducible builds: <locked dependencies, one allowed source per package, pinned toolchain, offline build check>
- Not allowed: <libraries or licences, with why and what to use instead>

## Evals

- Suite: <folder>; segments: <file>; run: `<command>`
- Gate: <per segment; no case that passed every baseline run fails now>
- Judge: <which model, which criteria, calibrated against what>
- Model under test and where results are kept: <…>

## Database

- Engine and data-access library: <PostgreSQL and EF Core | …>; one context per module: <yes | no>
- Raw SQL allowed for: <audit insert, lease, queue pick | none>
- Roles script: `<deploy/database/bootstrap.sql>`; migration job: `<command>`; it fails when: <…>
- New migration: `<command>`; pending-model-changes check: `<command>`
- Change report: `<script command>` then `<report tool command>`; pipeline threshold: `<classes>`
- Previous-version test and restore drill: <where they run>
- Audit table and its guards: <table, revoked rights, trigger, the job's rights check>
- Not settled: <backups, row-level security, …>

## Identity

- Provider and adapters: <setting name and values>; stand-in: `<folder>`; its assumptions listed in: `<README>`
- Roles and what each means and does not mean: <table>
- Named policies: <list>
- Personas (synthetic): <name, groups, roles, shows> ; where the evaluation actors live: `<file>`
- Provider orders (group, rule, resource) are fulfilled by: <team>

