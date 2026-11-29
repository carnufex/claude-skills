---
name: testing
description: Decide which kind of test a change needs and where it goes - unit and slice tests, an authorisation matrix, token negatives, canaries for telemetry, tokens and isolation, a few end-to-end journeys, a smoke after deploy - and which test backs each security claim the repository makes. Use when adding an endpoint, a tool, a screen or a rule, when writing the checks of a review key, when a test layer is built for the first time, or when asked how something should be tested.
---

# Testing

Which layers exist, their commands and what each proves are in `.claude/profiles/engineering-practice.md` (*Testing*).
Missing: read the test setup and CI, write the section from `../way-of-working/templates/profile.md` (state "not built" for
a layer that does not exist), tell the user in one line. This skill is about choosing the layer; evaluation of model
behaviour is `llm-evals`.

## When a layer gets built

A test is written before the code it tests: it is the review key of the issue, committed first. A test **layer** is built with
the first change that needs it, not before. Say in the profile which layers are built.

| Layer | Proves | Built with |
|---|---|---|
| Unit and slice | logic; each handler's outcomes, including denied and failing | the first slice |
| Architecture | module boundaries and the repository's written rules | the first module |
| Authorisation matrix | every endpoint against anonymous, no role, user, another user, admin | the first endpoint behind sign-in |
| Token negatives | wrong audience, wrong issuer, bad signature, expired, missing scope, a token meant for another hop | the first protected endpoint |
| Telemetry canary | a marker in a request or a tool result reaches no log, metric or span (`telemetry`) | the first request |
| Token canary | no token in logs, traces or the database | the first stored run or session |
| Isolation canary | one caller never sees another's data | the first stored per-user data |
| End-to-end journeys | ten to twenty paths a user takes, through the real client | the first walking skeleton |
| Smoke after deploy | sign-in, one read, its audit record and trace, on the real environment | the first deploy |
| Secret scan | no known secret shape or real identifier in added lines | now (`secrets`) |

## Rules

1. **The matrix is generated, never hand-kept.** It lists the routes the application exposes. A route without an expected
   outcome for every kind of caller fails the build, so a new endpoint cannot be forgotten.
2. **Sign in as a test identity** from the real identity setup. No test sets a user by header, skips validation or builds a
   principal by hand above the edge.
3. **Both sides of every permission.** A caller that may and one that may not. Anything that returns user data is tested with
   two different users.
4. **End to end uses a scripted dependency** where one is non-deterministic (a model, a payment provider): replies are fixed,
   so the run is deterministic and cheap. Never assert on a model's wording in an end-to-end test: that belongs in `llm-evals`.
5. **Few journeys.** A journey is a path a user takes, not a feature list. If a slice test can show it, it is not a journey.
6. **Tests are synthetic.** Fixtures, identities and recorded stubs are invented. A real incident is reproduced with invented
   data.
7. **A failing security test is fixed in the code.** Never by loosening the test, adding an exception to the matrix without a
   decision, or widening an allow-list.
8. **No sleeping.** Wait on a condition: an event on a stream, a row in a table.
9. **A bug fix gets the regression test** that fails before the fix.
10. **A check that expects a failure says why it failed.** Match the reason in the output, not only a non-zero exit: a crash
    or a missing project also exits non-zero.

## Security claims and the test behind each

The repository keeps one table: claim, test. A new rule or a new claim in a decision record gets a row and a test in the same
change. Typical rows:

| Claim | Test |
|---|---|
| Tools are filtered before the model sees them | assert on the tool list sent to the model, per identity |
| An audit record is written first | make the audit store fail; no action happens |
| Tokens are never stored | search the database, logs and traces after a run |
| Content labelled not kept reaches no disk | a scripted conversation with marker strings; no marker in the database, a log, a trace or a writable path |
| Tool definitions are pinned | change a description on a stub; the system refuses it |
| Tool results are data | a planted instruction in a fixture is flagged and narrows the run (`untrusted-content`) |
| Answers cannot carry data out | a planted record asks for an outside image; the browser makes no outside request |
| A switched-off feature is gone | switch it off as an administrator; the endpoint and the tool are absent for everyone (`feature-flags`) |
| The local identity setup never runs in production | a test that starts the production configuration and finds it absent |

## In a review key

A key points at tests from these layers by name. A key for an endpoint includes its matrix rows. A key for a tool includes the
telemetry canary and the denied caller. A key that touches a screen includes the journey that crosses it.

When every built layer runs in one command, that command is what a pipeline calls: each step with its own pass or fail line.
Every test project runs exactly once, so a new one is never left out; a new layer that belongs in the pipeline becomes a step.
