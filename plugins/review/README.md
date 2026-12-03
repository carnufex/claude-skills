# review

Two reviews for two jobs, and a rating that says who may approve.

- **review-sweep**: a whole codebase, or one area of it, reviewed across architecture, security, usability, modernity,
  reliability (including the 3 am question), performance, tests and docs. Reviewers run in parallel on a smaller model; the
  orchestrating session re-verifies, merges and de-duplicates, then files **one GitHub issue per verified finding** with the
  repository's labels.
- **review-hotspots**: one pull request or diff. A "Human review: look here first" map of at most three entries (where, why it
  is dangerous in *this* diff, what to verify by hand in a minute, verdict), ranked by hotspot, then at most five blocker or
  should-fix findings. No polish. Checks the linked issue's acceptance criteria and asks the 3 am question of every hotspot.
  When the diff touches the profile's person-reviewed paths, the map goes at the top of the PR description. On the session's
  own PR it then fixes its findings itself (a failing test first, one commit per finding) and spawns a fresh `fix-reviewer`.
- **change-risk**: one change, rated `harmless` (the agent may approve it), `low` (the person who started it may) or `high`
  (another person must). `scripts/risk-floor.mjs` reads the paths, the changed lines and the size and sets a floor; a fresh
  reading by `references/rubric.md` can only raise it. No rating counts as `high`. A server that enforces it takes both files
  as a pinned copy. The model (the strictest rule wins, no result falls back to a person) is that of Anthropic's Claude
  Approvals; the text and the code are our own.
- **fix-reviewer** (agent, sonnet, read-only tools): the independent half of that loop. Given only the branch, the fix commits
  and the findings, it reproduces each scenario on the branch and before the fixes, reads the fixes for tailored tests and
  new problems, runs the tests, and answers `CLOSED` or `OPEN` per finding. A new one every round, at most three rounds.

Everything the plugin writes (maps, findings, issues, fix commits) is in English, whatever language the request was in.

## Install

```text
/plugin marketplace add carnufex/claude-skills
/plugin install review@carnufex
```

## Profile

`.claude/profiles/review.md` in the reviewed repository, from `skills/review-sweep/templates/profile.md`: *Read first*,
*Areas*, *Project rules*, *Not a finding*, *Tests policy*, *Issues* (label scheme), *Hotspots*, *Person-reviewed paths* and
*Noise*. Both skills create it on first use if it is missing.
