---
name: mcp-connector
description: Create an MCP server for an internal system, or add or change a tool on one - what the server must enforce itself, how a tool is named, classed and bounded, when the MCP endpoint lives inside the system's own application, what a handover needs and how a changed tool reaches the platform. Use when working in a connector repository or on a connector SDK or template, when exposing a system's API to an agent, or when a tool's description or schema changes.
---

# MCP connectors

Each internal system gets one MCP server. The platform team builds it; the team that owns the system then owns and runs it.
Build it so it can be handed over, and so it is safe when hosts other than the platform call it.

Repository facts (the connector template and SDK, where tools are registered, the allowed risk classes and credential modes,
the conformance command) are in `.claude/profiles/agent-platform.md` (*Connectors*). Missing: `agent-profile` describes how to
create it.

## A connector is

- Its own repository, pipeline, namespace and identity-provider registration, created from the connector template in the
  software catalog. Never a folder in the platform repository.
- Built on the connector SDK, which provides token validation and exchange, the audit record, the telemetry allow-list and
  rate limiting. Do not reimplement these.
- Registered in the catalog with its owning team, and with the platform team as maintainer until handover.

## The server enforces everything itself

The platform's catalog and profiles only cover people who come through the platform. Other hosts may connect directly. So in
the server:

1. Reject any token whose audience is not this server.
2. Authorise per tool with a named policy. Do not rely on the caller having filtered the tool list.
3. Write the audit record before calling the system.
4. Emit metadata-only telemetry (`telemetry`).
5. Apply a rate limit per client and per user.
6. Never forward the incoming token. Exchange it for a token whose audience is the system.

## When the MCP endpoint lives inside the system

Some systems get their MCP endpoint as a module of the application itself instead of a separate server, to reuse the
authorisation the application already has. Rules 1 to 5 still hold, rule 6 changes, and these apply:

- **The token is used, not exchanged.** The endpoint is registered under the application's own resource identifier, so the
  incoming token was issued for this application. Passing it to the application's own API is not forwarding it to another
  party.
- **A tool reaches data only through the application's own endpoint pipeline**, with the caller's token: routing, policies,
  filters and validation all run. A tool never calls a handler, a repository or the database directly. An architecture test
  enforces it (`testing`).
- **A policy on the tool is for the tool list**, so callers do not see tools they cannot use. It is never the only check.
- **A parity key proves it.** For every tool and every persona, the tool's result equals the API's result, refusals included.
  It is a review key of kind `parity` and runs when either side changes (`review-key`).
- **A query that reaches related data is checked again.** If a tool or endpoint can expand into other entities, show that each
  of them is authorised as its own endpoint would do.

Order and joins belong in the system: prefer one search endpoint to a tool per table (`playbook`, *First: does it belong in a
playbook?*). Letting the model write a program that calls the API is a spike to run and evaluate first, not something to build
on an ordinary issue.

## Adding a tool

| Decide | Rule |
|---|---|
| Name | `<system>.<verb>_<noun>`, stable once released |
| Risk class | `read`, `write` or `destructive`, declared on the tool; only the classes the profile allows in this phase |
| Credential mode | the caller's delegated credential unless the issue says otherwise |
| Storage label | the default, unless the system's owner says its data must not rest on disk; then the registration says so for the whole system. The connector itself never writes a result to disk, under either label (`run-lifecycle`) |
| Description | Short, says when to use the tool and when not to. It is prompt text the model reads: no data, no real identifiers, no instructions to the model beyond the tool's use |
| Input schema | Narrow types, enums where the system has them, no free-form "query" object when fields exist |
| Result | Bounded: a page size, a maximum size, ids plus the fields a person would need. Large content is fetched by a second tool |
| Errors | Expected outcomes are results with a stable code: `not_found`, `forbidden`, `too_many_results`, `upstream_unavailable`. No exception text in the result |

Every tool ships with evaluation cases in the connector's repository: the normal case, a caller without permission, an empty
result, and a result at the size limit (`llm-evals`).

The platform offers a tool only as its registration says. The registration holds the tool's name, description, input schema,
whether it is read-only and a hash of those. A connector that serves anything else for that name, or does not mark the tool
read-only where the registration says so, gets the tool refused. A new tool, or a changed description or schema, is therefore
two reviewed changes: the connector's, and its registration in the platform.

## Before handover

- The catalog names the owning team; alerts route to their on-call; the runbook is in the technical docs.
- The owner holds the identity-provider registration and the credential for the namespace (`secrets`).
- The conformance suite passes: audience check, per-tool authorisation, telemetry canary, tool-description lint.
- Review keys, evaluation cases and tool descriptions are in the repository.

## After a tool changes

A changed schema or description changes what the model reads. Profiles pin the hash of each tool they use. Bump the pinned
hash in the platform through a pull request, which runs the evaluation suite for every profile that lists the tool
(`agent-profile`, *Which segments a change touches*).

3 am: a failed tool call logs the tool name and the error type or status, never its arguments or result; the audit record
written first shows what was attempted.
