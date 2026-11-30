# agent-platform

For repositories that build a service which runs an LLM agent for its users: one agent loop, many kinds of work, tools that
reach internal systems, and runs that outlive a request. The skills hold the method; each repository's facts (where the loop
and the profiles live, the tool limits, the run states it supports) are in `.claude/profiles/agent-platform.md`. Nothing here
names a product, a host or a system.

These skills are for the coding agent that **builds** the platform. The text the platform's own runtime model reads is what
`agent-profile` and `playbook` teach you to write.

- **agent-profile**: a profile is data that shapes one kind of work (instructions, a tool allow-list, skills, limits).
  Profiles only narrow, a tool budget per request, short instructions, no routing by model call, prompt text is code, and
  which evaluation segments a change touches. Owns the profile template.
- **playbook**: text the runtime agent loads on demand: a procedure or a system guide. First decide whether the knowledge
  belongs in a playbook, in the tool or in a workflow; then how to write, pin and evaluate it.
- **mcp-connector**: one MCP server per internal system, built to be handed over. What the server enforces itself, an
  endpoint that lives inside the system, how to add a tool (name, risk class, credential mode, bounded result, stable error
  codes) and what to do before handover and after a tool changes.
- **run-lifecycle**: a run as a stored job: states, saving each step, one runner per run, repeating only what is safe,
  cancelling, and content that must never rest on disk. The rule behind it: a run row never holds a token.

## Install

```text
/plugin marketplace add carnufex/claude-skills
/plugin install agent-platform@carnufex
```

## Profile

`.claude/profiles/agent-platform.md` in the repository, from `skills/agent-profile/templates/profile.md`: *Loop and profiles*,
*Playbooks*, *Connectors*, *Runs* and *Not kept*. When it is missing, each skill reads the repository, asks once for what the
files do not show, writes the section it needs and says so in one line.

Pairs with `engineering-practice` (`telemetry`, `untrusted-content`, `secrets`, `llm-evals`, `design-gap`) and `delivery`
(`decision`, `review-key`).
