# Agent platform profile

<!--
Read by the agent-platform plugin's skills (agent-profile, playbook, mcp-connector, run-lifecycle).
Facts about THIS repository only; the skills hold the method. Delete a section that does not apply: a missing section
means "use the skill's default". Never put a secret, a real identifier or an internal host name here if the repository
is public.
-->

## Loop and profiles

- The agent loop lives in: <module or folder>; the profiles live in: `<folder>/<name>/`
- Profiles built in as resources, or loaded at start from: <where>
- Entry points that select a profile: <assistant in the UI | source system | alert source>
- Limits and their names in `profile.yaml`: <max_steps, max_output_tokens, max_tools_per_request, …>
- Tool budget per request: <default 15>; what happens above it: <retrieval picks per question>
- What a run records about its profile before the first model call: <name, hashes of files and tools>
- Not built yet: <list>

## Segments

| Changed file | Evaluation segments to run |
|---|---|
| `<profile>/instructions.md`, `profile.yaml`, a skill of that profile | that profile's segments |
| shared base instructions | all |
| a tool description or schema | every profile that lists the tool |
| the model, server configuration, the loop | all |

- Suite and how it is run: see the `engineering-practice` profile, *Evals*

## Playbooks

- Procedures live in: `<folder>`; system guides live in: `<connector repository>/<folder>`
- Index budget per profile: <tokens or entries>
- Example guide to copy: `<path>`
- How the runtime loads one (tool name): `<load_skill>`; the trigger check in code: <how>

## Connectors

- Connector repositories are created from: <template in the software catalog>; the SDK: <package>
- Registration of tools in the platform: `<folder>/<connector>.json` with fields <name, description, schema, readOnly, hash>;
  the hash function: <where>
- Risk classes allowed in this phase: <read | read, write>; credential modes allowed: <user_delegated | …>
- Identity of the next hop (token exchange, audience per system): <how>
- Conformance suite: `<command>`
- Catalog (owning team, on-call): <where>

## Runs

- Run store and its states in this phase: <queued, running, waiting: owner, final states | …>
- Lease length and renewal: <seconds>; shared model cap: <setting>
- Events stream: <protocol, reconnect rule>
- Endpoints: start `<…>`, watch `<…>`, cancel `<…>`
- Runs continue with nobody present: <no | yes, with a service identity>

## Not kept

<!-- Only if some data must not rest on disk. -->
- Which data carries the label, and who decided: <name the decision record>
- Who may raise the label (instance, system, profile, user): <list>
- Memory store: idle expiry <minutes>, cap <MB>
- Canary test: `<command>`; signals: <gauge names>
