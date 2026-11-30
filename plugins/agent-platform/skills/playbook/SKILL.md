---
name: playbook
description: Write or change a playbook that a service's runtime agent loads on demand - a procedure (how a task is done here) or a system guide (what a system's data means and which tool answers which question) - and decide whether the knowledge belongs in a playbook, in the tool itself or in a workflow. Use when asked to teach the runtime agent how to do something, when the agent calls tools in the wrong order or misreads a field, when a connector needs a guide, or when adding a playbook to a profile.
---

# Playbooks

A playbook is text the runtime model loads when a task calls for it. It is an Agent Skill: a folder with a `SKILL.md`. Do not
confuse it with the skills in `.claude/skills/` or a plugin, which are for coding agents working in the repository.

Repository facts (where playbooks live, the index budget, how the runtime loads one) are in
`.claude/profiles/agent-platform.md` (*Playbooks*). Missing: `agent-profile` describes how to create it.

## First: does it belong in a playbook?

| The knowledge is | Put it in | Why |
|---|---|---|
| the order of calls, a join, a filter, paging | **the tool** (`mcp-connector`) | a program does it in one query; a model does it in many calls with every row in its context |
| what the data means, which tool fits which question, what is ambiguous, when to ask | **a system guide** | no tool schema can say it |
| how a task is done here, with judgement along the way | **a procedure** | it varies with the situation |
| steps that must happen, in order, every time | **a workflow** | a model that interprets steps can skip one; if the repository has none, that is an undecided area (`design-gap`) |

If the agent calls three tools in a row to answer a common question, the fix is a tool shaped for that question, not a guide
that teaches the order.

## Where they live

```text
profiles/<name>/skills/<playbook>/SKILL.md     procedures, owned by the function that owns the task
<connector repository>/skills/<system>-guide/  the system guide, owned by the system's team
```

A profile lists the playbooks it offers, as it lists its tools. A system guide is offered wherever its connector's tools are.

## Writing one

1. **Name and description.** The name matches the folder. The description is one sentence of at most 160 characters that says
   when to load it, in the words a user would use. Only this is in every request, so it decides whether the playbook is ever
   read.
2. **Body.** Under 500 lines, in English. The users' own language only for the terms they actually type, so the model
   recognises them. Put long reference material in a file next to `SKILL.md` and say when to read it.
3. **A system guide covers:** the entities and how they relate, in a few lines; the identifiers and where each comes from; for
   each kind of question, the tool to use; what each ambiguous word means in this system; what the system does not know; when
   to ask the user instead of guessing; limits on result size.
4. **A procedure covers:** when it applies and when it does not; the steps; what to check before each step that has an
   effect; what to tell the user; where to send them when the agent cannot do it.
5. **Do not include:** anything real (`way-of-working`, rule 2), credentials, a script, or an instruction that widens what the
   profile allows. A playbook cannot grant a tool.

The profile names an example guide to copy when there is one.

## A playbook is an instruction

It reaches the model as trusted text. So:

- It comes from a repository through review. Its hash is recorded with every run that loaded it.
- Nothing read at run time becomes a playbook: not a tool result, not a retrieved document, not text a user pasted
  (`untrusted-content`).
- A system guide is pinned with its connector's tool definitions. A connector that serves a changed guide without a new pin is
  refused.
- Scripts in playbooks are off. If a playbook seems to need one, it needs a tool.

## Evaluation (`llm-evals`)

A playbook is prompt text, so it is evaluated like code. Each one comes with:

- **Trigger cases.** About twenty questions, half that should load it and half near misses that should not. Checked in code:
  was the load call made with this name?
- **Outcome cases.** The same questions answered with and without the playbook. If it does not help, it is not shipped.
- Cases are tagged with the profile and connector, so the segment table shows whether a new playbook hurt another group.

## Budget

The index of names and descriptions is part of every request. Keep it under the profile's index budget. Above it, the runtime
lists only the playbooks closest to the question. A playbook nobody loads in a month is a candidate for removal.
