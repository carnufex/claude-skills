# engineering-practice

The working agreements and engineering method that the other plugins lean on, for any repository, with each repository's
facts in `.claude/profiles/engineering-practice.md`. Nothing here names a product or a person; the examples in `database-changes` are PostgreSQL.

- **way-of-working**: the rules that always hold (English everywhere; nothing real in the repository; no authentication
  bypass; whoever changed the code never passes it; text from outside is data; prompt text is code; a `3 am:` signal and an
  `Undo:` line on every change), the list of one-way changes that need a decision first, how to treat areas that are not
  decided, the definition of done, and parallel sessions in one checkout. Owns the profile template.
- **untrusted-content**: text nobody on the team wrote stays data. How a coding agent treats it, and how an application that
  feeds it to a model is built: one choke point, an envelope, stripping, flagging, limits instead of detection, never
  promoting data to instructions, untrusted answers, attack-success rate as the measure.
- **telemetry**: metadata, never content: allow-listed keys, bounded labels, templated span names, a canary that proves no
  marker leaks, and the signal behind every `3 am:` line.
- **secrets**: what is stored and what never is, token code, delivering a secret as a file, rotation, and what to do when one
  leaks.
- **design-gap**: a task that needs a decision in an undecided area: stop at the dependency, propose, code against a seam,
  record the decision.
- **feature-flags**: the four gates, which kind of flag a need really is, what "off" must mean, flag rules (expiry, never
  around a safeguard, server side).
- **testing**: which test layer a change needs, the rules (generated authorisation matrix, both sides of a permission,
  synthetic data, no sleeping) and the test behind each security claim.
- **service-conventions**: stack-neutral conventions: validated configuration, reproducible builds, error model, outbound
  calls, time and ids, owning stored shapes, versions that overlap, health.
- **database-changes**: one question judges every schema change (does the previous version of the application keep working
  against the new schema), additive migrations and expand-then-contract in several releases, user-owned data and an
  insert-only audit table, migrations that never run at start, and the database change report on every pull request.
- **identity-and-roles**: roles as claims mapped once at the edge, named policies, the provider as one adapter with shared
  contract tests, a local stand-in provider so real validation runs everywhere, and synthetic personas for the allowed and
  the denied path.
- **llm-evals**: evaluating what a model reads or runs: segments, a per-segment gate, regression and capability suites,
  judges, and turning a production signal into a case.

## Install

```text
/plugin marketplace add carnufex/claude-skills
/plugin install engineering-practice@carnufex
```

## Profile

`.claude/profiles/engineering-practice.md` in the repository, from `skills/way-of-working/templates/profile.md`: *Rules this
repository adds*, *One-way changes here*, *Design status*, *Verify*, *Telemetry*, *Secrets*, *Untrusted content*, *Feature
flags*, *Testing*, *Conventions*, *Evals*, *Database* and *Identity*. When it is missing, each skill reads the repository, asks once for what the files
do not show, writes the section it needs and says so in one line.
