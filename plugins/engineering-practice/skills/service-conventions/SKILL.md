---
name: service-conventions
description: Conventions for code that is not specific to one area, stated stack-neutrally - one image with per-deployment configuration that is validated at start, reproducible and offline-capable builds, an error model mapped in one place, outbound calls with resilience and no retry of unsafe methods, injected time and unguessable ids, health endpoints, owning the shape of what is stored, and compatibility while old and new versions overlap. Use when creating a project or package, adding configuration, writing error handling for an endpoint, calling another service, storing anything, adding a dependency, or changing an API or an event.
---

# Service conventions

The stack-specific choices (the options mechanism, the error type, the resilience library, the id format, the banned
libraries, the lock-file and registry setup) are in `.claude/profiles/engineering-practice.md` (*Conventions*). Missing: read
the repository's build and startup code, write the section from `../way-of-working/templates/profile.md`, tell the user in one
line. Where the profile is silent, the rules below are the default.

## Configuration

One image, several deployments. Whatever differs between deployments is a setting, never code.

- No address, host name, provider name or product name in code.
- **Settings are typed and validated when the application starts**, one options object per module, bound once. A wrong
  setting stops the start with a message that names it. It never fails at the first request.
- Code reads its module's options, never the raw configuration.
- A secret is a path to a mounted file, never a value in a setting (`secrets`).
- The application does not know its runtime: it reads settings and secrets as files at fixed paths, listens on one port and
  finds other services by configured addresses. No dependency on a cluster's API or name resolution, or a host path.

## Builds are reproducible

- Dependency versions in one place, lock files committed, and the pipeline restores from them in locked mode.
- The toolchain version is pinned and does not roll forward by itself.
- Every package has one allowed source (a mirror or a registry map).
- Container images are referenced by digest and come from the organisation's registry.
- Nothing phones home: telemetry opt-outs for build tools are set in the pipeline and the dev container, and a new tool that
  sends usage data gets its switch added in the same PR. A client loads no font, script or image from an outside host.
- Where the build must work offline, a pipeline step builds and tests once with outbound network denied.

## Libraries

Before adding a package ask: is it needed, is its licence allowed, is it maintained, does it reach the network. Say so in the
PR. The profile lists what is not allowed and why (for example a licence change that needs a paid plan). Copyleft and
source-available licences need a decision. Fast-moving packages are pinned exactly and upgraded in a PR of their own, with the
evaluation or conformance suite as the gate.

## Errors

- A handler returns a typed result. Expected outcomes come from one closed set (`not_found`, `forbidden`, `conflict`,
  `invalid`, `unavailable`, `too_large`, `too_many_requests`).
- They are mapped in **one** place per module to the transport's error form (problem details, a stream event). Application
  code never builds a transport error itself; an architecture test fails on one.
- Codes are stable and listed in the module's contract. A message for a person comes from the translations, by code.
- Every error a user sees carries a **reference**, the trace id, so support finds the trace without reading content.
- Exceptions are for bugs and broken infrastructure. An exception's message is never shown to a user and never logged
  (`telemetry`).

## Calling another service

- Through a named, typed client with the standard resilience policy: a total timeout, a per-attempt timeout, retries with
  backoff and a circuit breaker.
- **Retries are off for methods that change something.** The default often retries every method.
- A request or run has one time budget; the timeouts of the calls inside it fit within it.
- A dependency that is down makes the service degraded, not unready, unless it cannot serve without it. Readiness depends on
  your own database and settings only; otherwise every replica restarts when one dependency is busy.

## Time and identifiers

- Time comes from an injected clock, never `now()` called directly. Stored and sent as UTC.
- Identifiers are time-ordered UUIDs created by the application. An identifier shown to a user or put in a URL never reveals a
  count.

## What you store, you own

- **Never persist a library's own serialised state as the truth.** Store your own shape and rebuild the library's session from
  it, never the other way round, so a library upgrade cannot strand stored data.
- Stored shapes carry a version number from the first commit.
- Not everything may be stored: where a label says content must not rest on disk, the store decides that, not each caller.

## Versions overlap

During a rollout the old and the new version run at the same time, a browser may hold the old client for hours, and a job
started before a deploy resumes after it. So:

- **The API changes by adding.** A field or an endpoint is removed only when no client that uses it can still be running. The
  committed API description is compared with the previous one in every PR; a breaking difference needs a decision.
- **Events and stream messages change by adding.** A client ignores what it does not know.
- **A job or record stored by the previous version must work on this one.** A test loads a stored item of each earlier shape.
- **The database changes by adding** (expand, then contract in a later release).
- The client sends its build version and the server can tell it to reload.
- A public contracts project records its public surface beside it, so a change shows up in the diff.

## Health

- `/alive`: the process is up and nothing else. `/health`: it can serve, meaning its database answers and its settings are
  valid. Log the first failure and the recovery once each, and do not remember a failure: a database that comes back makes the
  instance ready without a restart.
- Neither endpoint reveals versions, settings or dependency names to an unauthenticated caller.

## Project hygiene

- Nullable or strict types on, warnings as errors, analysers on, deterministic builds, formatting enforced by the build so no
  one argues about it in review.
- Tests sit beside what they test; test names say the behaviour, not the method.
- One purpose per PR, small enough to read in ten minutes.
