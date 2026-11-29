---
name: secrets
description: Handle credentials, client secrets, keys, certificates and tokens - what may be stored and where, how token code is written, how a secret reaches an app, how it is rotated, and what to do the moment one may have leaked. Use when adding or rotating a secret, writing code that acquires or caches tokens, wiring a credential into a deployment, or when a secret may have reached git, a log, an issue, a build output or a cloud model.
---

# Secrets and tokens

The secret store, how values reach the app, the scan command and where a leak is reported are in
`.claude/profiles/engineering-practice.md` (*Secrets*). Missing: read the deployment files and the CI setup, write the section
from `../way-of-working/templates/profile.md`, ask the user once for what the files do not show, and carry on. Never guess a
store or a path.

## What is stored, and what never is

Decide per kind, and write it in the profile:

| Kind | Rule |
|---|---|
| A user's tokens | process memory only, until they expire. Never in a database, on a disk, in a queue message, in a log or in an audit record, encrypted or not |
| Refresh tokens | held only where the user holds them (their own browser, their own device); discarded on receipt anywhere else |
| The application's own credentials | in the secret store, scoped to that application and nothing else |
| Anything in the repository | none: no plain secret manifest, no `.env`, no key file, no value in a fixture, issue, PR or chat with a coding agent |

## Token code

- Acquire tokens through one component. No other code builds a token request or reads a provider's claim names.
- A token is for one audience. Never forward a token to a different service; refuse one issued for another audience.
- Cache an exchanged token in memory until the earlier of its own expiry and the incoming token's, keyed by a hash of the
  incoming token. No shared cache for user tokens.
- Token types are opaque: their text and JSON show no token. Tokens never enter a prompt, a tool argument, a tool result,
  a log or a trace. A refusal logs the reason and the trace id, never the token.

## Delivering a secret

1. Mount it as a file. Do not pass it as an environment variable: those leak through process listings, crash dumps and child
   processes.
2. Commit only the sealed or referenced form (a sealed secret, an external-secret reference). Never the plain value.
3. One scope per application: a secret is bound to its namespace and name, and another application cannot read it.
4. **Rotation** means a new value at the source and a new commit. Sealing the same value again is not rotation, because every
   earlier ciphertext stays in history.
5. Shared secrets are acceptable for a spike and a test instance. Before production a confidential client authenticates with
   a certificate whose private key is generated where it is used.

## If a secret leaks

A secret that reached git, a log, an issue, a build output or a cloud model is compromised, even if the commit is removed
afterwards.

1. Rotate it at the source first.
2. Then remove it from where it leaked, and say on the issue what was exposed and for how long.
3. Add the pattern to the secret scan if the scan did not catch it.
4. Tell the person the profile names.

## In tests and fixtures

Test credentials are invented and live in the test setup. A real credential in a test is a leak. A scan false alarm is
allow-listed on its line with the profile's marker, never by turning the scan off.
