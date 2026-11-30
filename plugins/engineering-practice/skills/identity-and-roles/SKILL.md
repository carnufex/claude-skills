---
name: identity-and-roles
description: Work with sign-in, roles and test personas in a service behind an organisation's identity provider - how a role reaches the code, named policies, the identity provider as one adapter, a local stand-in provider so the real validation runs on a laptop and in tests, and synthetic personas used for sign-in, fixtures and evaluation. Use when adding or changing an endpoint's authorisation, a role or a policy, a persona, the token validation settings, anything in the local identity stand-in, or when a feature must be tried as a user who may and a user who may not.
---

# Identity, roles and personas

Repository facts (the roles and what each does and does not mean, the identity provider and its adapters, the stand-in
provider and its assumptions, the persona table) are in `.claude/profiles/engineering-practice.md` (*Identity*). Missing: read
the authentication code, the instance configuration and the test setup, write the section from
`../way-of-working/templates/profile.md`, tell the user in one line.

## Roles

A repository defines few roles, each with what it **means** and what it does **not** mean. The usual shape:

| Role | Means | Does not mean |
|---|---|---|
| user | may use the service: ask, see their own data, call the tools the catalog allows them | any access the source system would not give them |
| admin | may operate the service: usage and health, audit metadata, switching a feature or connector off, quotas, rollout | reading another user's data; more access in a source system; changing the tool catalog outside a pull request |
| none | signed in and not entitled | gets a 403 with a plain explanation, and one audit record |

What an administrator can do beyond the table is an undecided area (`design-gap`). A new administrative capability needs a
decision before code.

Rules:

1. **A role arrives as a claim and is mapped once.** The provider emits a role claim for the service's resource from an
   issuance rule on a directory group. The edge maps claims to the internal principal and drops every other claim. No slice
   reads a claim name, a group name or a token.
2. **Policies have names.** Endpoints ask for a named policy (`Service.User`, `Service.Admin`), never for a role string inline.
3. **Administrators act as themselves.** A tool call by an administrator still uses the administrator's own delegated token.
   The admin role never widens what a source system returns.
4. **Administrative actions are audited** like tool calls: record first, then act.
5. **Roles and catalog groups are different things.** A role says what someone may do in the service. A catalog group says
   which connectors and profiles they are offered. Both arrive as claims and both are checked before the model sees a tool list.
6. **No development bypass.** Never write "if development, skip authentication" or accept a header that names the user. The
   local stand-in provider exists so that the real validation code runs everywhere (`way-of-working`, rule 3).

## The identity provider is an adapter

Providers get replaced, and an instance may run in a network with another one. So everything that knows a provider sits in one
adapter, chosen by one setting in the instance configuration.

- An adapter does three things: validates a token from its provider, maps the provider's claims to the internal principal, and
  gets a token for the next hop (the token broker).
- Nothing outside the adapter names a provider, a grant type, a claim or a provider library's type. An architecture test holds
  that line (`testing`).
- A refusal is logged with a reason from a fixed set (`token refused <reason>`), never the token or the claims (`telemetry`).
- A token broker that keeps what an exchange returns (a refresh token) is a secret store: check the library's cache before
  adopting it (`secrets`). Plain HTTP for the exchange is an acceptable answer.
- **Every adapter passes the same contract tests**: the two-hop exchange, each refusal, the role mapping and the persona
  matrix. Each runs them against the stand-in or a standard provider in a container. An adapter that has not passed them is
  not an option in any instance configuration.
- The stand-in is never an instance's provider. An instance with no directory to federate to is a design question
  (`design-gap`): do not solve it with local accounts in the service.

## The local stand-in provider

A small development-only service imitates the parts of the real provider the service uses: the authorisation and token
endpoints, discovery and keys, the authorisation code flow with PKCE, and the on-behalf-of exchange. The service runs its
production token code against it, including both exchanges of a tool call.

- It serves HTTPS only on loopback and refuses to start outside development and tests.
- Its signing key is created at start and never leaves memory, so its tokens are worthless anywhere else.
- Its configuration holds personas, resources with their role rules, and clients, and **no secrets**: client secrets come from
  configuration at run time.
- Role rules are per resource, as issuance rules are. A rule you add here must also be ordered for the real provider, or the
  feature works on the laptop and nowhere else. Put the order on the issue, and who fulfils it.
- It encodes **assumptions** about the real provider (the split between issuer and access-token issuer, claim names, the shape
  of the role claim, which tokens an exchange returns). Keep them in a list in its README. The real test instance is the truth:
  when it differs, change the stand-in, never the service's validation to fit the stand-in.
- The service refuses to start in production with an authority on a loopback address. That check and its test are
  person-reviewed.

## Personas

The same synthetic identities are used for sign-in, connector fixtures and evaluation. A minimal set:

| Persona | Shows |
|---|---|
| `actor-a` | the ordinary allowed path |
| `actor-b` | isolation: nothing of `actor-a` is visible (a different group) |
| `actor-admin` | administrative screens, and that they add no data access |
| `actor-none` | the denied path |

The profile holds the real table (groups and roles). Sign in through the stand-in's picker page, or pass a login hint in
automated checks. All names are synthetic (`way-of-working`, rule 2).

## For every endpoint or screen

- A test as a persona that may, and a test as one that may not. `actor-none` and an anonymous caller are both covered.
- Anything that returns user data has a test with `actor-a` and `actor-b` showing that neither sees the other's.
- The review key of an issue that touches authorisation includes the denied path (`review-key`).

## Adding a role or a persona

1. A new role is a decision (`decision`): who gets it, from which group, what it allows.
2. Add the role rule and, if needed, a persona to the stand-in's configuration, and the persona to the evaluation actors. All
   names are synthetic.
3. Add the named policy at the edge and tests for the allowed and the denied path.
4. Put the provider order (group, rule, resource) on the issue; it is fulfilled by whoever runs the provider.
5. Update the tables in the profile.

3 am: a refused token or an entitlement failure is a log line with the reason code and the trace id, and a counter by reason,
so a provider outage looks different from a bad rollout of a role.
