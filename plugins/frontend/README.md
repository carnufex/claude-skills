# frontend

Web client work in a repository where functionality and design must stay apart, with the Angular team's own guidance next to
it. Each repository's facts (folders, lint rule, token files, the chosen interface) are in `.claude/profiles/frontend.md`.

- **frontend-structure**: the three parts (`core/` functionality, `design/` presentation, `features/` thin shells), what each
  may import and hold, the linted import rule, issues scoped as functionality or design, tests and review keys for each,
  tokens in two layers (identity and role), standard controls from the framework's library, how an organisation's visual
  identity is respected, and the rules for streaming screens and timelines of an agent's steps. Owns the profile template.
- **angular-developer**: the Angular team's official skill: components, signals, `httpResource`, forms, DI, routing, SSR,
  animations, styling, testing and the CLI, as references read when the task calls for them. Vendored unchanged from
  <https://github.com/angular/skills> (MIT, Copyright 2026 Google LLC); `SOURCE.md` records the commit.
- **angular-new-app**: the Angular team's official skill for creating a new Angular application with the CLI. Vendored
  unchanged the same way.

The repository's own build rules (pinned versions, one package source, no outside hosts) and `frontend-structure` win where
they differ from the vendored skills. To update the vendored skills, replace the directories with a newer upstream commit in a
change of their own and record the commit in `SOURCE.md`.

## Install

```text
/plugin marketplace add carnufex/claude-skills
/plugin install frontend@carnufex
```

## Profile

`.claude/profiles/frontend.md` in the repository, from `skills/frontend-structure/templates/profile.md`: *Parts*, *Build
rules*, *Sign-in*, *Identity and tokens*, *Chosen interface* and *Tests*. When it is missing, the skill reads the repository,
asks once for what the files do not show, writes it and says so in one line.

Pairs with `engineering-practice` (`testing`, `untrusted-content`, `service-conventions`) and `delivery`.
