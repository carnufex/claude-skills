---
name: telemetry
description: Add or change logs, metrics, spans, dashboards or alerts so they carry metadata and never content - names, outcomes, durations, sizes and counts, with a fixed allow-list of keys, bounded metric labels, templated span names and a canary test that proves no marker leaks. Use before writing any log line, metric, span attribute, dashboard panel or alert, when reviewing code that does, and when writing the 3 am line of a PR.
---

# Telemetry: metadata, never content

Telemetry says how the system behaves. It never contains what users sent or what other systems returned: it is stored longer,
read by more people and shipped to more places than the data itself. The stack, the key allow-list, the canary and the
signals are in `.claude/profiles/engineering-practice.md` (*Telemetry*). Missing: read the repository's logging and
telemetry setup, write the section from `../way-of-working/templates/profile.md`, tell the user in one line. If the profile
says the metadata-only rule does not apply, follow it, but still keep secrets and personal data out.

## What may be recorded

The shape of an event, never its content.

- **Names from a fixed set:** operation, tool, module, model, route template.
- **Outcomes:** allow or deny, success or failure, `error.type` as the exception type name or a stable error code.
- **Measurements:** duration, request and response bytes, item counts, token counts, queue wait.
- **Identity:** a user id on spans and logs when the profile allows it. Never as a metric label.
- **Versions and hashes:** build, schema or prompt version.

## Rules

1. **Keys come from an allow-list.** Every attribute key is a constant in one file. An unlisted key is dropped in the process
   and again in the collector. Adding a key is one PR that changes the constants, the collector allow-list and the canary
   together.
2. **Logs use typed, templated methods.** No string interpolation into a message, no free-text `Log(...)`, no `ex.Message`,
   no `ex.ToString()`. Log the exception type and an error code.
3. **Metric labels are bounded.** A fixed set of values defined in code. Never a user id, a record id, a URL or free text.
4. **Span names are templates.** `execute_tool tickets.search`, never a name that contains an identifier; HTTP spans use the
   route template, not the path.
5. **Content capture stays off** in every instrumentation library, in every environment that sees real data.
6. **When in doubt, record a size.** If a value might be content, record its length or a count and nothing else.
7. **A failure path has a signal.** For each way the change can fail there is a log line with the ids that localise it, a
   metric or a trace, and an alert where a person must act. Emit the signals from the first version of a feature.
8. **Dashboards and alerts change in the same PR** as the code that emits the signal.

## Before opening the PR

- Run the canary: it plays a scripted request whose body, query, path, headers and results contain marker strings, captures
  every log, span and metric, and fails if a marker or an unlisted key appears. No canary yet: write one with the first
  telemetry you add.
- Write the `3 am:` line: which alert fires, which log line with which ids localises it, which metric or trace shows it.

## Known leaks to check for

- Identifiers in the path and query string of an outgoing call.
- SQL statement capture in database instrumentation.
- Formatted log messages from libraries at debug level.
- Error texts and tool descriptions that quote data back.
- Exception messages from HTTP clients: they often include the URL and the response body.
- A header or a token copied into a span by an instrumentation default.
