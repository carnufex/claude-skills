---
name: design-gap
description: Work at the edge of what is decided - when a task needs a design decision in an area the repository marks as open, in design, a pending spike or a working assumption, or when the right behaviour is written down nowhere. Make the gap visible with a short proposal, finish everything that does not depend on it, code against a seam and record the decision when it comes. Use before writing the first line that depends on an undecided choice, such as a new credential mode, a new place content is stored, a write or destructive action, a cache shared between users, or an agent calling an agent.
---

# Working at the edge of the design

Parts of a system are decided and parts are not. Code written on a guess becomes the design by accident. When a task reaches
an undecided area, make the gap visible and keep the code on the decided side of a seam. The status table, the decision
records and the seams are in `.claude/profiles/engineering-practice.md` (*Design status*). Missing: look for a status table
in `AGENTS.md`, `docs/` or an ADR index; if there is none, say so and treat anything not written down as open.

## Recognise the gap

You are in a gap when the task needs any of these and no decision record or instruction covers it:

- a new credential mode, a stored credential, or a new place where content is persisted
- a write or destructive action, or an approval step
- an index of content from another system, or a cache shared between users
- one automated component calling another, or a model call used for routing
- a new telemetry key that could carry content
- a dependency on something a pending spike has not yet proven

## What to do

1. **Stop before the first line that depends on the answer.** Finish everything that does not.
2. **Write a decision proposal** on the issue, short: the question in one sentence; the option you recommend and why; one
   alternative and what it would cost; what in the repository changes with each; which rule it touches, if any. Use the
   `decision` skill's format when it is installed, and ask the person as it describes.
3. **Put the undecided part behind an interface** that exists or that the proposal names, with the smallest implementation
   that keeps the tests green. Mark it with a comment that references the issue.
4. **Do not widen a rule to make the task pass.** A rule that always holds is not adjusted in a PR that also adds a feature.

## When a decision is made

Record it as a decision record in the repository, update the status table, and update or add the skill or doc that covers the
area, all in the same change. A decision that lives only on an issue is lost at the next migration.
