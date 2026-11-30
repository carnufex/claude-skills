---
name: run-lifecycle
description: Work on how an agent run starts, is stored, pauses, waits and resumes - the run row and its states, the lease, saving each step, content that must not rest on disk (the storage label), reattaching a client to a run, cancelling, what may be repeated after a restart, and what a resumed run uses for identity. Use when changing the agent loop, the run endpoints or the event stream, adding a reason to wait (approval, input), making a tool long-running, or handling restarts, timeouts and retries.
---

# Run lifecycle

Every run is a stored job. The request that starts it returns at once, each step is saved when it completes, and a run can
stop and continue later on another replica. Runs that continue with nobody present are a separate capability that needs its own
decision (`design-gap`).

Repository facts (which states exist in this phase, lease length, the stream protocol and endpoints, the label's rules and
memory limits) are in `.claude/profiles/agent-platform.md` (*Runs*, *Not kept*). Missing: `agent-profile` describes how to
create it.

## The rule that shapes everything

**A run row never holds a token.** The user's token lives in the memory of the replica that received it. So a run that acts as
the user moves forward only on a request from that user: the client reconnecting, an approval, an answer, the next message.
Each of those carries a fresh token.

Do not "fix" a run that cannot continue by storing a token, a refresh token or anything derived from one, encrypted or not
(`secrets`). Work that must continue with nobody present uses a service identity, which is a decision of its own.

## States

| State | Means | Leaves it when |
|---|---|---|
| `queued` | accepted, waiting for a model slot under the shared cap | a slot is free |
| `running` | one replica holds the lease and, in memory, the owner's token | it finishes, fails, or needs something |
| `waiting: owner` | the lease was lost, the token expired, or the client went away | the owner's client reconnects or returns |
| `waiting: approval` | a write tool's exact arguments are stored and the owner is asked | approved, denied or expired |
| `waiting: input` | the agent or a tool asked the user a question | the user answers |
| `completed`, `failed`, `cancelled`, `expired` | final | |

The profile says which of these the phase supports. A new reason to wait is a decision, not a code change.

## Rules

1. **Save each step when it completes.** A model reply and a tool result are each written before the next step starts, with a
   save that is not cancelled by the client going away. The stored messages are the checkpoint. There is no second copy of the
   state.
2. **Rebuild from the store on every step.** Nothing a run needs to continue lives only in memory, except the token and the
   content of a conversation that is not kept (below).
3. **One runner per run.** A replica takes a lease with a conditional update and renews it. Losing the lease stops the work at
   once.
4. **Starting and watching are separate requests.** The start returns the run id. The event stream can be opened again at any
   time, on any replica, and begins with what is stored; a reconnect carries the last event id and gets the steps after it.
5. **Repeat only what is safe.** After a restart a model call and a read tool may be repeated. A write tool never is: the audit
   record and a "started" mark are saved before the call and the connector gets an idempotency key. A resume that finds
   "started" with no result tells the user and asks the model to verify, and does not call again.
6. **Check again at resume.** Role, tool catalog and profile are evaluated when a run continues, not remembered from when it
   stopped. An approval is bound to its owner, the tool, a keyed hash of the exact arguments and an expiry.
7. **Waiting is stored content.** A waiting run and the arguments of a pending write are stored encrypted for their owner and
   expire with it. In a conversation that is not kept, nothing waits longer than the content lives.
8. **Waiting is free, running is not.** Time spent waiting does not count against the run's time budget. Every model call goes
   through the shared cap, interactive runs first.
9. **Cancelling reaches the model server.** A cancelled run stops generating, releases its slot and its lease, and is saved as
   `cancelled`. The owner cancels; anyone else gets a 404. Saving `cancelled` and clearing the lease is one conditional update;
   the replica that took the request signals its own loop, and a run held by another replica finds the lease gone at its next
   renewal or save and stops. A cancelled run is not a lost lease: its failed renewal neither logs "lease lost" nor counts as
   an expiry.
10. **A run is the owner's.** Reading, watching, cancelling and resuming a run are the owner's alone, and a test shows it with
    a second identity (`testing`).

## Content that is not kept

Some data must not rest on disk. Every conversation therefore has a **storage label**, `kept` (the default) or `not-kept`.
Which data carries the label is the organisation's decision, never the model's and never a coding agent's.

**Who raises it.** The label only ever rises, and the strictest source wins: the instance's configuration (every
conversation), a system's registration (from the first call to that system), a profile (every conversation that uses it), the
user (that conversation).

**From the step that raises it, everything after is not kept**: that tool's arguments and result, every later model reply,
every later message from the user and every later tool call. What the model writes after reading the data is derived from the
data. Turns stored before that step stay stored.

**Stored under both labels**, and free of content: the run row with its label, a record per step (kind, tool, sizes, duration,
outcome, time) and the audit record before each tool call.

**Where the content is.** In the memory of the replica that runs the conversation, in a store with an idle expiry and a size
cap, and in the memory of the browser tab. Nowhere else. It sits behind the same store interface as the database one, so the
loop still rebuilds from the store on every step.

1. **Never write it and delete it later.** A row that was written is in the database's log and in its backups. Not-kept
   content is never handed to the database, encrypted or not. Storing it is a one-way change (`way-of-working`).
2. **No other disk either.** No temporary file, no cache on disk, no crash dump, and no swap for the container. A response that
   carries content says `Cache-Control: no-store`. A connector follows the same rule, and so must the model server (no request
   log, no prompt cache on disk): that is a requirement on whoever runs it.
3. **Losing it is a normal outcome.** A restart, the idle expiry or the cap drops the content. A run in flight ends as
   `expired` with the reason `content-not-kept`. The step records remain, so the user sees what was read and when, and asks
   again. A read is then repeated with a fresh token, which also checks the permission again.
4. **Never show a conversation without its content as if it were whole.** A request that reaches a replica without the content
   answers that it is gone. With more than one replica, routing keeps a user on one replica.
5. **Nothing derived from it is stored:** no title written by the model, no summary, no memory, no evaluation case, no "share
   with support".
6. **The store decides, not the caller.** The database store refuses content for a not-kept conversation, and that refusal has
   a test.
7. **Lowering a label is a decision.** Changing a system from `not-kept` to `kept` goes through `decision`.

Signals, metadata only: a gauge of not-kept conversations and the bytes they hold, and a counter of lost content by reason
(`restart`, `idle`, `cap`).

3 am: an alert when the held bytes near the cap.

If the organisation's rule on what "not kept" means is not written down, assume the strictest reading (no bytes on any disk)
and say so on the issue. Other designs (the browser carries the history sealed by the server; content stored under a key that
exists only in the browser tab) fit behind the same store interface, and each is a decision (`design-gap`).

## Telemetry (`telemetry`)

State transitions with time in state, lease expiries, resumes, repeated steps, and a gauge of waiting runs by reason and age.
Metadata only.

3 am: an alert on runs marked `running` whose lease has expired, and on writes left "started" without a result. The log lines
carry the run id.

## Tests every change here needs

- Kill the runner between two steps: another replica continues from the saved step when the owner returns, and the audit trail
  shows which step was repeated.
- The same with the token expired: the run waits, and continues on a request with a fresh token.
- Two replicas try to take the same run: one does.
- A resume by someone who is not the owner is refused.
- A search of the database after a run finds no token.
- The storage canary: a scripted not-kept conversation with marker strings. No step after the label has content in the
  database, and the markers are in no log, trace or writable path of the container.
- Kill the replica during a not-kept run: the run ends as `expired` with the reason `content-not-kept`, the step records are
  still there, and no content comes back.
- A kept conversation calls a system registered as not-kept: the earlier turns stay stored, and nothing after that call is.

## What the libraries give

Check what the agent framework in use ships before building: serialising and restoring a session and tool approval are
usually there, a durable session store and the lease are usually not. A protocol for agent events carries an approval to the
client and back; reattaching to a stream is the service's own. Tools answer within the request; one that cannot needs the
protocol's long-running extension, which is a decision.
