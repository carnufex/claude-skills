---
name: frontend-structure
description: Work in a web client while keeping functionality and design apart - which of the three parts a change belongs in (core, design, features), what each part may import and hold, how each is tested, how an issue is scoped as a functionality or a design issue, and how design tokens, standard controls and an organisation's visual identity fit together. Use when adding or changing a screen, a component, a store, event-stream handling, a design token, a theme, a style, or any test of the web client. Also sets up the repository's frontend profile on first use.
---

# Frontend: functionality apart from design

The web client has three parts. The rule between them is the point of the whole structure: a new look must not need a change
in behaviour, and a new behaviour must not need a change in look.

| Part | Holds | Never holds | May import |
|---|---|---|---|
| `core/` (functionality) | state as signals or stores, API clients, the event stream, the table from a result type to a component name | a template, a style, a reference to the DOM | nothing from `design/` or `features/` |
| `design/` | token files, presentational components with inputs and outputs, layout, themes, icons | an injected application service, a request, a business condition, a choice of wording | nothing from `core/` or `features/` |
| `features/` (shells) | one thin component per screen that passes a store's values to design components and events back | styling beyond placing parts; logic beyond wiring | `core/` and `design/` |

Repository facts (the folders of the three parts, where wording lives, where the import rule is linted, how tokens become CSS,
how sign-in is done, the chosen layout and the screens) are in `.claude/profiles/frontend.md`.

## Profile missing?

Copy `templates/profile.md` to `.claude/profiles/frontend.md` and fill it from what the repository shows: the source folders,
the lint configuration, the token files, the translation files, the test setup and the design documents. Write only what you
found; leave a section out rather than invent a rule. Ask the user once, in one message, for what the files do not say, and
tell them in one line that you wrote it. A repository that does not have the three parts yet starts with the profile's
*Parts* section and the lint rule, as its own issue.

## Angular's own guidance

For how Angular itself is written (components, signals, `httpResource`, routing, forms, testing, the CLI), load
`angular-developer`; for a new workspace, `angular-new-app`. They are the Angular team's official skills (this plugin vendors
them unchanged). The rules in this skill and the repository's build rules (`service-conventions`) win where they differ.
Typical differences, which the profile confirms or replaces:

- Versions are pinned and locked (lock file, a clean install in CI); never `@latest`, never a global install, never `npx` of a
  package the workspace does not pin.
- Packages come from one source (the organisation's mirror where there is one); a package is added only as any other new
  dependency is.
- No font, script or image from an outside host; colours and type come from the token files.
- The three parts above decide where code goes, whatever the CLI generates by default.

## First: which kind of issue is this?

- **Functionality**: something the application does. It changes `core/`, and `features/` where a screen gains or loses a
  part. It does not touch `design/`.
- **Design**: how something looks or is laid out. It changes `design/`. It does not touch `core/`.
- An issue that needs both is two issues, or says why it cannot be. If a functionality issue needs a component that does not
  exist, the component is a design issue first, built against invented example data.

Do not change the other part "while you are there". Report it as discovered work (`new-issue`, "Found in").

## Rules

1. **The import rule is linted.** A failing boundary check is fixed by moving the code, never by an exception in the linter's
   configuration.
2. **A presentational component is a function of its inputs.** No injected application service, no request, no reading of a
   store. If it needs data, it gets an input. If it needs to cause something, it emits an event.
3. **No literal colour, size, spacing or font outside the token files.** Components use the tokens' custom properties. A
   missing token is a design issue.
4. **Interaction patterns come unstyled.** Menus, lists, tabs, trees and comboboxes use the framework's headless, accessible
   directives. The design part gives them their look.
5. **Wording is neither part.** Text lives in the translation files, in every supported language. A component receives a key
   or a ready string.
6. **A tool result or a model's answer is data.** `core/` decides which component shows a result of a given type. Nothing from
   a tool or the model is ever inserted as markup (`untrusted-content`).
7. **State of a long-running job lives in `core/`.** A component never works out for itself whether a run is waiting, running
   or finished.
8. **A streamed answer is announced once.** One live region, updated when the message is complete. Never a live region per
   message or per token.

## Tests (`testing`)

| What | Where | How it finds things |
|---|---|---|
| Functionality | `core/` unit tests, with no browser | by calling the store or service |
| A screen's behaviour | end-to-end journeys | by role, label and text. Never by a style class or the structure of the markup |
| Design | a screenshot per component and state, and an accessibility scan | by component and state, in the one container image the baselines were made in |

A functionality change that breaks a screenshot, or a design change that breaks a functional test, has crossed the line. Fix
the change. Do not update the other side's expectations to make it pass.

## Review keys (`review-key`)

- A functionality issue: a `spec` key of checks that pass or fail.
- A design issue: a `judgement` key. It names the person who decides and what they look at: the screenshot differences, and
  the screens at the widths and themes listed on the issue. An accessibility scan with no new findings is part of it and is
  checked by code.

## Person-reviewed

The token files, the theme, and the boundary and style lint configuration (list them in the review profile's person-reviewed
paths).

## What the organisation has, and what we build

Four things are often all called "the design":

| Level | What it is | Who owns it |
|---|---|---|
| Visual identity | colours, fonts, a logo, and rules for using them | the organisation's graphic manual; read from it, never invented |
| Design tokens | those values as named variables the code uses | ours to write, from the identity |
| Component library | buttons, fields, menus, dialogs built with the tokens | ours to choose and theme |
| Design system | all of the above with usage rules, documentation and an owner | usually none in use; say so in the profile |

So `design/` is built by us, on the organisation's identity:

- **Tokens, two layers.** Identity tokens hold the organisation's values (`brand.primary`, `font.body`). Role tokens say what a
  value is used for (`surface`, `text`, `accent`, `danger`) and point at identity tokens. Components use role tokens only, so
  a changed identity is a change in one file.
- **Standard controls** come from the framework's component library, themed through its system tokens with our role tokens.
  Do not hand-build a button, a field, a menu or a dialog.
- **Our own presentational components** are the ones no library has: a message, a tool call, the state of a run, a source
  link, the notice on a flagged result.
- **Identity tokens are the manual's values, unchanged.** Change them only when the manual changes. Role tokens carry the
  measured contrast of each pairing, and a value we derived (a dark theme the manual does not define, a neutral surface it
  lacks) is marked as derived, because it is ours to defend.
- **The rules of the identity manual bind every screen** (what the brand colour may be used for, which weights and styles are
  allowed, contrast level). They are listed in the profile. Accessibility is a floor, WCAG 2.1 AA unless the profile says
  stricter, and nothing may depend on colour alone.
- **A logo is used as delivered.** Never recolour, stretch, redraw or trace it, never put a gradient, tint or shadow over it,
  and never imitate its letterforms for a product name. If a sharper file is needed, ask the people who own the identity.
  Combining a logo with a product name is theirs to approve.
- **Fonts are served from our own origin** where the network is closed or the policy forbids an outside host.

## Streaming screens and a timeline of steps

A screen that shows an agent's work (a conversation, a run) follows the rules above and these:

- The run is a timeline that grows while the model works and folds into one row above the answer; opened in place it shows the
  whole run, repeated steps as one entry that can be opened.
- Show a bounded number of entries live and count the earlier ones. A long log ends with a way to a side panel.
- A side panel is optional: it opens only from a user's action, never by itself, never takes keyboard focus when it opens, and
  nothing in the conversation depends on it.
- Announce a finished answer once; announce the panel opening once; announce nothing per word or per step.
- A conversation that is not kept (`run-lifecycle`) is shown as that: its content is in the tab's memory only (nothing in
  `localStorage`, `sessionStorage`, IndexedDB or a URL), one line marks where it stopped being saved and why, a name in the list
  is never written from its content, and "share with support" and feedback with a comment are absent.
- A notice about something new (news, an incident) is one line, never a dialog, never takes focus, is announced once, and an
  unread dot never carries the message alone: the text says it too, for a screen reader as well.
