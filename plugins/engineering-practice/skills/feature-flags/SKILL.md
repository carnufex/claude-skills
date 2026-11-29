---
name: feature-flags
description: Switch unfinished work or a whole module on and off without a build, and for a chosen group - the four gates (in the build, switched on, for this group, not stopped), which kind of flag a need really is, what off must mean for a module, and when something is authorisation and not a flag. Use when hiding unfinished work behind a flag, rolling a feature out to a pilot group, adding or removing a flag, designing an operations kill switch or an administrator's switch.
---

# Feature flags and module switches

Whether code is on, and for whom, is decided while the application runs. Adding new code is still a build: nothing is loaded
into a running application. The mechanism, the registry of release flags, the limit on how many may exist and the
administrator's switch are in `.claude/profiles/engineering-practice.md` (*Feature flags*). Missing: read how the repository
switches things today, write the section from `../way-of-working/templates/profile.md`, tell the user in one line.

## The four gates

A feature exists for a user only when all four pass.

| Gate | Decided by | Changed by | Takes |
|---|---|---|---|
| 1. In the build | the code is registered | a PR and a deploy | about an hour |
| 2. Switched on | the switch in configuration | a PR to configuration | minutes, no build |
| 3. For this group | the groups on the switch, matched against the caller's claims | the same configuration, or group membership | minutes |
| 4. Not stopped | the operations switch, in a store | a click by an administrator | seconds |

The operations switch can only stop or narrow. It never turns on something configuration has off, or gives a feature to a
group that configuration does not name.

## First: which kind is it?

| Need | Kind | What to do |
|---|---|---|
| Merge unfinished work without showing it | release flag | a flag with an owner and a removal date in the registry; remove it within two weeks of release |
| Give it to a pilot group first | rollout | the switch with the group; remove the group when everyone has it |
| Stop something that misbehaves, fast | operations | the operations switch. Do not invent one per feature: the existing granularity covers it |
| Only some people may ever use it | **not a flag** | authorisation: a role, a policy. A flag that lives for years is a permission in disguise |
| Compare two versions of a prompt | not a flag | a cohort rollout read per segment (`llm-evals`) |

## What "off" must mean for a module

Each has a test, run with the switch off:

- Its endpoints answer `404`.
- Its tools and instructions are not in what a model is offered.
- Its background workers do nothing.
- The client's list of what this user has does not include it. The client never evaluates a flag; it asks the server.
- Its migrations still run and its tables stay. Switching on is never a schema change, and a migration is never behind a flag.
- No other module fails. The core never names an optional module.

## Rules

1. **A switch is never the only guard.** The authorisation check behind an endpoint still runs when the switch is on.
2. **Evaluate on the server, once per request**, from one snapshot, so a request cannot see a switch both on and off.
3. **Never put a flag around** a security check, an audit write, a telemetry allow-list or any other safeguard. Those are
   not features.
4. **Names are constants**, in one file per module. No flag name is built from a string.
5. **Release flags expire.** Each has an owner and a date; a test fails when the date has passed. Keep a small cap on how
   many exist at once: adding one beyond it means removing one first.
6. **Record what was on.** A run or a request records which switches were on, so a change in a signal can be tied to one.
7. **Flag state in telemetry is metadata:** the flag's key and its result, never the context it was evaluated for beyond the
   user id (`telemetry`).
8. **A flag that changes what a model reads** (a tool, a skill, instructions) is a prompt change: it is evaluated with the flag
   on, for the segments it touches, before any group gets it (`llm-evals`).
9. **Flipping a switch is a two-way change.** Its PR says `Undo: switch it off`. Removing a flag's code path says `Undo: revert`.
10. **Changes to switches are audited.** A configuration change is a PR. An administrator's switch writes an audit record
    first, then takes effect.
