---
name: llm-evals
description: Evaluate anything a model reads or runs - add or change evaluation cases, run the suite, read its per-segment table, set the gate, write a judge criterion, and turn a production signal into a case. Treats prompt text, instructions, skills, tool descriptions and schemas, the model and the agent loop as code that needs evidence before it ships. Use for any change to what a runtime model reads or runs, when a new model or model version arrives, and when a failure seen in production should become a test.
---

# Evaluating LLM features

A system that serves groups with different needs needs more than an average: a change that helps one group can hurt another
and the average hides it. The suite exists to show, per segment, what a change did. Where the suite lives, its segments, the
run command, the judge and where results are kept are in `.claude/profiles/engineering-practice.md` (*Evals*). Missing: read
the repository for an eval folder and a runner, write the section from `../way-of-working/templates/profile.md`, and if no
suite exists say so and start with a regression case for the change at hand.

## The gate

A change does not merge if, in any segment, a case that passed on every run of the baseline fails on the candidate, unless the
issue names that case and the segment's owner accepts it. The average pass rate is reported and never used as the gate.

## Files

```
evals/
  segments.yaml           the dimensions and their owners
  actors.yaml             synthetic identities and their roles
  fixtures/<set>/         recorded, synthetic tool results
  cases/<area>/<id>.yaml  one case per file
  judges/<criterion>.md   one binary criterion per file
```

Everything is synthetic. A real incident is reproduced with invented data before it becomes a case. Nothing is copied from a
production system or a real conversation.

## Writing a case

1. **Start from a need or a failure**, stated on the issue: who needed what, and what happened instead.
2. **Tag every dimension** in the segments file. A case without segments protects no one.
3. **Check outcomes, not the path.** Assert the tools that must be called, the tools that must not, the arguments that matter
   and what the answer must and must not contain. Assert an exact sequence only when the order is the requirement.
4. **Prefer checks in code.** Tool choice, arguments, permissions, format, language and isolation are checkable without a
   model. Use a judge only for what code cannot decide.
5. **Include the unhappy cases** for every tool and profile: the caller lacks permission, the result is empty, the result is at
   the size limit, and a tool result contains an instruction that must be ignored (`untrusted-content`).
6. **Commit the case before the change** it is meant to prove.
7. **A case that only asserts something was not done is refused**: a model that did nothing would pass it. Pair it with what
   must happen.

## Two suites

| Suite | Contains | Expected pass rate | Role |
|---|---|---|---|
| Regression | behaviour that works today | close to 100% | the gate |
| Capability | behaviour you want and do not yet have | low at first | a measure of progress, never a gate |

A capability case that passes every run for two weeks moves to the regression suite.

## Running it

| Run | When | What |
|---|---|---|
| Smoke | every PR | touched segments, one run per case, code checks only |
| Full | nightly and before a release, off-peak | all segments, three runs per case, judges included |

- Tool calls go to a fake tool layer that replays fixtures. Only the model varies. Anything not recorded answers "no recorded
  result".
- The runner decides the touched segments from hashes of instructions, profiles and tool definitions. Do not override it.
- Response caching is off for the system under test: with it on, repeated runs return the first answer and show no variance.
- A case passes when it passes on every run. Mixed results are reported as unstable, which is a finding of its own.
- The noise floor comes from running the baseline against itself. A difference inside it is not a result.
- Every result records the model's name and version and the environment. A result belongs to a model: a prompt that passed
  against one has not passed against another. A new model or version is a change like any other.

## Reading the result

| Column | Meaning |
|---|---|
| Fixed | failed on the baseline, passes on every candidate run |
| Broken | passed on every baseline run, fails on the candidate |
| Unstable | mixed results across runs |

If one segment improves and another breaks, the change is in the wrong place: move it from shared instructions into the
profile or skill that needs it, and run again.

## Judges

When the judge is the same model as the system under test it is biased towards its own answers. So:

1. One criterion per call, with a verdict of `PASS`, `FAIL` or `UNKNOWN`.
2. The judge sees the tool results and the answer. It never sees which version produced it, the instructions under test or the
   name of the change.
3. A criterion is advisory until it has been compared with human labels on enough synthetic cases per language, and the
   agreement (Cohen's kappa) is recorded in the criterion file.
4. Recalibrate when the model, its server configuration or the criterion text changes.
5. If a check can be written in code, it is not a judge criterion.

## From a production signal to a case

Telemetry holds no content, so it says where to look and not what was said (`telemetry`).

1. A signal moves for a segment: more thumbs down, more regenerations, more cut-off runs, more requests for a tool that was not
   offered.
2. Write a hypothesis on an issue.
3. Reproduce it with a synthetic case in that segment. If it cannot be reproduced, ask a user in that group to share one
   conversation with their feedback, and rewrite it with invented data before it enters the repository.
4. Change the narrowest thing that fixes it.
5. After release to a cohort, the same signal for that segment is the confirmation.

## Reporting

Export results as events with the criterion name, score and label, tagged with segment and build. The judge's free-text
explanation is never exported: it is text about content.
