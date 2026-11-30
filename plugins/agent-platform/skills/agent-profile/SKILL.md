---
name: agent-profile
description: Create or edit an agent profile, its instructions, its tool set or its skills in a service that runs one LLM agent loop for many kinds of work. Use for any change to text the runtime model reads, including shared base instructions and tool descriptions, and when asked to add a "new agent", a router or a classifier call. Also sets up the repository's agent-platform profile on first use.
---

# Agent profiles

The platform runs one agent loop. A profile is the data that shapes one kind of work: instructions, a tool allow-list, skills
and limits. Specialisation is done by adding or changing a profile, never by adding a second agent or a router model call.

Repository facts (where the loop and the profiles live, the limits and their names, which segments a file touches, what is
not built yet) are in `.claude/profiles/agent-platform.md`.

## Profile missing?

Copy `templates/profile.md` to `.claude/profiles/agent-platform.md` and fill it from what the repository shows: the loop's
module, the profile folder and its `profile.yaml` (or equivalent), the evaluation suite and its segment file, the
connector registrations. Write only what you found; leave a section out rather than invent a rule. Ask the user once, in one
message, for what the files do not say. Tell them in one line that you wrote it.

## Layout

```text
profiles/
  _base/instructions.md        shared by every profile; a change here touches all segments
  <name>/
    profile.yaml               name, title, entry points, tools, skills, limits
    instructions.md            what is specific to this kind of work
    skills/<skill>/SKILL.md    instructions loaded only when a task calls for them (see `playbook`)
```

The profile's fields, in the order a reader needs them:

| Field | Meaning |
|---|---|
| `title` | the name a person is shown; the model never reads it |
| `entry_points` | where this profile is selected: an assistant in the UI, a source system, an alert source |
| `tools` | allow-list of tool names; the caller's role catalog is applied first, then this list |
| `skills` | playbooks the loop may load on demand |
| `limits` | most model responses per run, most output tokens, most tools offered per request |
| `credential_modes` | which modes its tools may use |
| `risk_classes` | which classes of tool it may call |

The profile's own field names and defaults are in the repository's profile (*Loop and profiles*).

## Rules

1. **A profile only narrows.** It never grants a tool the caller's role does not allow. Authorisation is decided before the
   model sees a tool list, never by the profile's prose.
2. **A small tool budget per request** (the profile says how small; fifteen is a good default). If the allow-list is longer,
   tools are selected per question by retrieval. Do not solve a long list by writing a longer prompt.
3. **Instructions stay short.** A procedure that is needed sometimes goes into a playbook, so it costs tokens only when it is
   used.
4. **No routing by model call.** Profiles are chosen by entry point. Do not add a classifier call unless evaluation results
   show the entry point and retrieval are not enough, and the issue says so.
5. **One run never combines untrusted input, sensitive data and state change** without a person approving. A profile that
   reads untrusted text gets no write tools (`untrusted-content`).
6. **Prompt text is code.** Every change goes through a pull request and the evaluation suite. Every run records its profile
   (name, title) and hashes of its files and of the tools offered **before its first model call**, so a failure can be tied to
   the exact text that ran.

## Which segments a change touches

Use the profile's table (*Segments*). The shape of it is always the same: a change to one profile's instructions or skills
touches that profile's segments; the shared base touches all; a tool description or schema touches every profile that lists the
tool; a change of model, server configuration or the loop touches all. The evaluation runner computes this from hashes. Do not
narrow it by hand.

## Steps for a change

1. State on the issue which user need the change serves and which segment it belongs to.
2. Add or update evaluation cases that would show the improvement. Commit them first (`llm-evals`; the issue's review key is
   of kind `eval`).
3. Make the change.
4. Run the suite for the touched segments. Read the segment table, not the average.
5. If any segment regresses beyond the noise floor, the change is not done. Narrow it to the profile that needs it, or move it
   into a playbook.

3 am: the run record names the profile and its hashes, so a bad answer in production is tied to the text that produced it.
