---
name: change-notes
description: Tell the people who use or administer a product what is new - the change note a pull request adds, the News line in the pull request description, a manifest of notes built into the release, and the rules for a product feature that drafts, publishes and withdraws a "what's new" entry. Use when a change is something a user or an administrator would notice, when writing a pull request description, or when working on a what's-new feature, its administrator screen or the tool that builds the manifest.
---

# Change notes

People who use the product see a short list of what is new. It starts as a note written **with the change**, never as a commit
message. Repository facts (the folder for notes, the manifest tool and where its output goes, whether the product shows news
in the application, who may publish) are in `.claude/profiles/delivery.md` (*Change notes*). A repository without the section
has no news channel: write nothing and do not add one without asking for it.

## With every pull request

1. Ask: would someone who uses or administers the product notice this change?
2. **Yes**: add one file, `<notes folder>/<issue>-<slug>.md`, and put its path in the pull request description as
   `News: <notes folder>/<file>.md`.
3. **No** (a refactor, a test, tooling, documentation): write `News: none`, with a reason in brackets when it is not obvious.

A pull request check refuses a description without a `News:` line, where the repository has one (`ship` writes the line).

## A change note

```markdown
---
issue: 1234
audience: users
kind: new
module: inventory
---
Sites can be filtered by the power their equipment draws.
```

- `audience`: `users` or `admins`. `kind`: `new`, `improved` or `fixed`. `module` only when the change belongs to one module;
  it is the module switch's name (`feature-flags`).
- The text is one to three plain sentences, at most 300 characters, in English unless the profile says the product's users read
  another language, about what the person can now do or will now see. Present tense. No markup, links, identifiers, names,
  issue numbers or internal system names.
- Write it for someone who has never seen the code. "Fix null check in SiteQuery" is a commit subject. "A search for sites no
  longer fails when a site has no equipment" is a note.
- One note per thing a user would notice. Two pull requests for one feature: the note comes with the one that makes it visible.
- A note is untrusted text by the time it reaches a prompt or a screen. Never write an instruction to a reader or a model in
  one (`untrusted-content`).
- A wrong note is corrected with a pull request. The manifest takes a note's latest wording and leaves out a note that has
  been deleted.

## The manifest

A tool run in the pipeline lists the commits on the main line in order, each with its pull request number and the notes it
added, and its output is built into the release. It is deterministic and calls nothing outside the repository.

- Merge so that one pull request is one commit on the main line. The manifest follows first parents only.
- The pipeline checks out the full history for this step. The tool refuses a shallow clone, because a manifest of one commit
  would look valid and tell every instance that its previous build is unknown.
- The window is a fixed number of recent commits. An instance further behind than that gets no draft, and the administrator's
  screen says so.

## If the product shows the news itself

- **Build record.** The first time a build starts in an instance, the service writes one row for it, unique, so of several
  replicas one writes it.
- **Draft.** In the same transaction it makes a draft from the notes between the previous build and this one. No previous
  build, an unknown previous build, or a build older than the previous one: no draft, and the administrator's screen says why.
- **States.** `draft`, `published`, `withdrawn`, `closed`. Only `published` is ever returned to a user.
- **Text is data.** An entry is rows in the service's own schema. Correcting or withdrawing one needs no release.
- **Module items.** An item built only from one module's notes is returned only to users for whom that module's switch is on.
- **Seen.** One row per user says which entry they last opened.

Rules:

1. Publishing, withdrawing and editing an entry need the administrator role, and are audited: record first, then act
   (`identity-and-roles`).
2. No endpoint returns a draft, a commit subject, an issue or a pull request link to a caller who is only a user. Test it as a
   user, as someone with no role and anonymously (`testing`).
3. A prompt that drafts the entry holds the notes' text, kind and module, and nothing else from the manifest.
4. Text pasted back by an administrator is rendered through the answer renderer (`untrusted-content`): sanitised, no markup,
   links only to listed hosts.
5. An item that names no note, or a note that does not exist, is marked on the screen and is not published until the
   administrator has edited or confirmed it.
6. Telemetry carries build identifiers, counts and states. Never the text (`telemetry`).
7. The notice a user gets is one line, never a dialog, never focus, announced once; an unread dot never carries the message
   alone.
8. Nothing is sent outside the application. Mail or chat messages are a new capability and need a decision (`design-gap`).
9. Publishing with a notice asks once, and says what cannot be taken back.

3 am: a log line when a build is recorded, with the previous build, the new build and the number of notes; the health page
shows a draft that has waited more than a week.

Undo: withdraw the entry. A notice already read cannot be taken back, which is why publishing is a person's action.

If the product's own model writes the draft, the prompt becomes text the runtime model reads: it moves under the repository's
agent profiles and gets evaluation cases (`llm-evals`), and the copy-and-paste path stays as the fallback.
